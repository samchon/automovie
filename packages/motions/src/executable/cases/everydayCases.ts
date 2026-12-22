import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanRest,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanProxemics } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanProxemics";
import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanRest } from "../../templates/everyday/tasks/AutoMovieMotionHumanRest";
import { AutoMovieMotionHumanGait } from "../../templates/locomotion/walking/AutoMovieMotionHumanGait";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { everydayActionCases } from "./everydayActionCases";
import { everydayBraceCase } from "./everydayBraceCase";
import { everydayGestureCases } from "./everydayGestureCases";
import { everydayLookCases } from "./everydayLookCases";
import { everydayPostureCases } from "./everydayPostureCases";
import { everydayStepCases } from "./everydayStepCases";
import { everydayTypeCases } from "./everydayTypeCases";
import { everydayCaseKit } from "./internal/everydayCaseKit";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { requireValue } from "./requireValue";

/** The gap that the approach case asks for, metres. */
const PERSONAL_GAP = 1.0;

export namespace everydayCases {
  export interface IStage {
    gesture?: everydayGestureCases.IStage;
    posture?: everydayPostureCases.IStage;
    action?: everydayActionCases.IStage;
    brace?: everydayBraceCase.IStage;
    type?: everydayTypeCases.IStage;
  }
}

/*
 * Capture cases of the everyday laws on the polygon man, each with the numeric
 * verdicts its family's acceptance names, so a sheet is read together with the
 * measured contacts it shows.
 */
export function* everydayCases(
  family?: EverydayCasesFamily,
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  only?: (name: string) => boolean,
  crossing?: Parameters<typeof everydayStepCases>[1],
  stage: everydayCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  function wants(name: string): boolean {
    return family === undefined || family === name;
  }
  const within = everydayVerdicts.within;
  const { event, angle, perform } = everydayCaseKit;
  const location = {
    file: "packages/motions/src/executable/cases/everydayCases.ts",
    line: 57,
    column: 3,
  };
  if (family === "step") {
    yield* everydayStepCases(bodies, crossing);
    return;
  }
  if (family === "look") {
    yield* everydayLookCases(bodies);
    return;
  }
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const context = (): everydayCaseKit.IContext =>
        everydayCaseKit.create(compiler, input, suffix, location);
      if (family === "gesture") {
        yield* everydayGestureCases(context, suffix, only, stage.gesture);
        continue;
      }
      const c: everydayCaseKit.IContext = context();

      if (wants("approach")) {
        const refusals: IMotionCaptureCase[] = [];
        const name: string = `everyday-approach${suffix}`;
        const approach: IMotionCaptureCase | null = FamilyCaseKit.attempt(
          refusals,
          name,
          (): IMotionCaptureCase => {
            const partner = id === "f-small" ? "m-tall" : "f-small";
            const prepared = perform(
              compiler,
              name,
              location,
              [
                [c.body, { x: 0, y: 0, z: 0 }, 0],
                [partner, { x: 0.4, y: 0, z: 3.2 }, 180],
              ],
              [
                AutoMovieMotionHumanChain.subject("a").play({
                  id: "approach",
                  location,
                  ...AutoMovieMotionHumanGait.approach({
                    target: { kind: "person", subject: "b", region: "sternum" },
                    at: AutoMovieMotionHumanProxemics.PERSONAL,
                  }),
                }),
                AutoMovieMotionHumanChain.subject("b").play({
                  id: "stand",
                  location,
                  ...AutoMovieMotionHumanEveryday.stand({ hold: 8 }),
                }),
              ],
              [],
              {
                shapes: ["a", "b"],
                keypoints: ["a", "b"],
                polygon: ["a", "b"],
                frames: [
                  { type: "site", performer: "a", path: ["sternum"] },
                  { type: "site", performer: "b", path: ["sternum"] },
                  { type: "joint", performer: "a", path: ["hips"] },
                ],
              },
            );
            const { motion, reader, bodies: cast, warnings } = prepared;
            const arrival: number = event(reader, "a", "arrive", "approach");
            const lastFootfall: number = event(reader, "a", "lastFootfall", "approach");
            const sample = requireValue(reader.read({ filmSecond: arrival }));
            const aActor = sample.performers.find((row) => row.id === "a");
            const bActor = sample.performers.find((row) => row.id === "b");
            const pa = aActor?.frames.find((row) => row.type === "site" && row.path[0] === "sternum")?.world.translation;
            const pb = bActor?.frames.find((row) => row.type === "site" && row.path[0] === "sternum")?.world.translation;
            const hips = aActor?.frames.find((row) => row.type === "joint" && row.path[0] === "hips")?.world.rotation;
            if (pa === undefined || pb === undefined || hips === undefined)
              throw new Error("Missing sternum or hips frame at arrival.");
            const gap: number = Math.hypot(pa.x - pb.x, pa.z - pb.z);
            const forward: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
              hips,
              { x: 0, y: 0, z: 1 },
            );
            const facing: number = angle(
              { x: forward.x, y: 0, z: forward.z },
              { x: pb.x - pa.x, y: 0, z: pb.z - pa.z },
            );
            return FamilyCaseKit.figures(compiler, reader, cast, {
              name,
              times: [
                { time: reader.interval.start, label: "start" },
                { time: arrival / 2, label: "walking" },
                { time: lastFootfall, label: "last footfall" },
                { time: arrival, label: "arrive" },
              ],
              targets: [{ at: pb, radius: 0.03, color: 0xd04040 }],
              verdicts: [
                within("gap error", Math.abs(gap - PERSONAL_GAP), 0.02, "mm"),
                within("facing", facing, 5, "deg"),
                ...everydayVerdicts.standard({ motion, reader }, "a"),
              ],
              diagnostics: warnings,
            });
          },
        );
        if (approach !== null) yield approach;
        else yield* refusals;
      }

      if (family === undefined) {
        yield* everydayLookCases([input], undefined, suffix);
        yield* everydayGestureCases(() => c, suffix, only, stage.gesture);
      }

      if (wants("rest")) {
        const refusals: IMotionCaptureCase[] = [];
        const name = `everyday-rest${suffix}`;
        const rested = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const places: readonly (IAutoMovieMotionHumanRest.IParams & {
            right: IAutoMovieMotionHumanRest.Place;
          } & AutoMovieMotionHumanRest.IClosing)[] = [
            { left: "pocket", right: "pocket" },
            { left: "hip", right: "hip" },
            { left: "crossed", right: "crossed", close: 0.15 },
            { left: "claspedFront", right: "claspedFront" },
            { left: "claspedBehind", right: "claspedBehind" },
            { left: "behindHead", right: "behindHead" },
            { left: "side", right: "chinRest" },
          ];
          let chain = AutoMovieMotionHumanChain.subject("a");
          for (const [index, hands] of places.entries())
            chain = chain.play({
              id: `rest-${index}`,
              location,
              ...AutoMovieMotionHumanRest.rest({ ...hands, hold: 1.5 }),
            });
          const { motion, reader, bodies: cast, warnings } = everydayCaseKit.one(c, name, chain);
          const actions = reader.actions.filter((row) => row.performer === "a");
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: actions.map((action, i): IMotionCaptureCase.ITime => ({
              time: action.interval.end - 0.05,
              label: places[i]!.right,
            })),
            verdicts: everydayVerdicts.standard({ motion, reader }, "a"),
            diagnostics: warnings,
          });
        });
        if (rested !== null) yield rested;
        else yield* refusals;
      }

      yield* everydayPostureCases(c, wants, stage.posture);
      if (wants("step")) yield* everydayStepCases([input], crossing, suffix);
      yield* everydayActionCases(c, wants, stage.action);

      if (wants("brace")) {
        const refusals: IMotionCaptureCase[] = [];
        const brace = FamilyCaseKit.attempt(
          refusals,
          `everyday-brace${suffix}`,
          (): IMotionCaptureCase => everydayBraceCase(c, stage.brace),
        );
        if (brace !== null) yield brace;
        else yield* refusals;
      }

      if (wants("type")) yield* everydayTypeCases(c, stage.type);
    } finally {
      compiler.close();
    }
  }
}

type EverydayCasesFamily =
  | "approach"
  | "look"
  | "gesture"
  | "rest"
  | "seat"
  | "bend"
  | "step"
  | "brace"
  | "type"
  | "stance"
  | "kneel"
  | "seated"
  | "conversation";
