import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanBaseball,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanSport } from "../../templates/activity/sport/AutoMovieMotionHumanSport";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { captureBody } from "./captureBody";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { requireValue } from "./requireValue";

type Kind = IAutoMovieMotionHumanBaseball.Kind;

export namespace baseballCases {
  export type IStage = Partial<Record<Kind, Parameters<typeof AutoMovieMotionHumanSport.baseball>[0]>>;
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/baseballCases.ts",
  line: 27,
  column: 3,
} as const;

const KINDS: readonly Kind[] = ["catcherCrouch", "groundBall", "battingStance"];

/*
 * Capture cases of the baseball fielding positions and rehearsed batting
 * stance from quiet standing.
 */
export function* baseballCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: baseballCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const subject = captureBody(input, LOCATION);
      const m = requireValue(compiler.model.product(subject, { type: "measure" }));

      for (const kind of KINDS) {
        const name: string = `baseball-${kind}${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const params = need(stage[kind], `${name} needs authored baseball stance staging.`);
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
            compiler,
            {
              name,
              seed: "baseball",
              location: LOCATION,
              performers: [{ subject: "a", body: subject }],
              composition: AutoMovieMotionHumanChain.subject("a").play({
                id: "baseball",
                location: LOCATION,
                ...AutoMovieMotionHumanSport.baseball(params),
              }),
            },
            {
              shapes: ["a"],
              keypoints: ["a"],
              polygon: ["a"],
              frames: [
                { type: "site", performer: "a", path: ["palmLeft"] },
                { type: "joint", performer: "a", path: ["chest"] },
                { type: "joint", performer: "a", path: ["leftFoot"] },
                { type: "joint", performer: "a", path: ["rightFoot"] },
                { type: "joint", performer: "a", path: ["leftHand"] },
                { type: "joint", performer: "a", path: ["rightHand"] },
              ],
            },
          );
          const ready: number = TouchVerdicts.event(reader, "a", "ready", "baseball");
          const relax: number = TouchVerdicts.event(reader, "a", "relax", "baseball");
          const mid: number = (ready + relax) / 2;
          const sample = requireValue(reader.read({ filmSecond: mid }));
          const actorFrames = sample.performers.find((row) => row.id === "a")?.frames ?? [];
          const at = (bone: AutoMovieHumanoidBone): IAutoMovieVector3 => {
            const f = actorFrames.find((row) => row.type === "joint" && row.path[0] === bone);
            if (f === undefined) throw new Error(`Missing joint ${bone} at ${mid} s.`);
            return f.world.translation;
          };
          const gloveFrame = actorFrames.find((row) => row.type === "site" && row.path[0] === "palmLeft");
          if (gloveFrame === undefined) throw new Error(`Missing palmLeft site at ${mid} s.`);
          const glove: IAutoMovieVector3 = gloveFrame.world.translation;
          const verdicts: IMotionCaptureCase.IVerdict[] =
            everydayVerdicts.standard({ motion, reader }, "a", "ground");

          switch (kind) {
            case "catcherCrouch": {
              const ahead: number = glove.z - at("chest").z;
              verdicts.push({
                name: "glove half an arm ahead of the chest",
                passed: ahead >= 0.5 * (m.upperArm + m.forearm),
                detail: `${(ahead * 1000).toFixed(1)} mm`,
              });
              break;
            }
            case "groundBall": {
              verdicts.push({
                name: "glove palm above the floor",
                passed: glove.y >= 0 && glove.y <= 0.1,
                detail: `${(glove.y * 1000).toFixed(1)} mm (0 to 100.0 mm)`,
              });
              break;
            }
            case "battingStance": {
              const feet = AutoMovieGeometryVector3.distance(at("leftFoot"), at("rightFoot"));
              const hands = AutoMovieGeometryVector3.distance(at("leftHand"), at("rightHand"));
              verdicts.push({
                name: "feet placed across the batting stance",
                passed: feet >= 2 * m.shoulderHalfWidth,
                detail: `${(1000 * feet).toFixed(1)} mm between feet`,
              });
              verdicts.push(
                everydayVerdicts.within("both hands on the rehearsed bat line", hands, 1.5 * m.hand, "mm"),
              );
              break;
            }
          }
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: TouchVerdicts.times(reader.interval, 0.1, [
              [ready, "ready"],
              [relax, "relax"],
            ]),
            verdicts,
            diagnostics: warnings,
          });
        });
        if (built !== null) yield built;
        else yield* refusals;
      }
    } finally {
      compiler.close();
    }
  }
}
