import { AutoMovieArchetypeInfant } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion as Quaternion, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieBody,
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanHousehold } from "../../templates/everyday/household/AutoMovieMotionHumanHousehold";
import { AutoMovieMotionHumanEveryday } from "../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanTasks } from "../../templates/everyday/tasks/AutoMovieMotionHumanTasks";
import { AutoMovieMotionHumanHandling } from "../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";
import { captureTimes } from "./captureTimes";
import { readMotionFeatureInstant } from "./feature/readMotionFeatureInstant";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { rigidCaptureProp } from "./internal/rigidCaptureProp";
import { toolCaseContact } from "./internal/toolCaseContact";
import { refusedCapture } from "./refusedCapture";

interface IPlacement {
  /** Bench height 150 mm below the standing elbow, in metres. */
  bench: number;
  /** Pickup lift, approach setback and hand retreat in metres. */
  lift: number;
  setback: number;
  retreat: number;
}

export namespace householdPlacementCases {
  /** Each body has its own work surfaces. No reference body supplies another's heights. */
  export type Placements = Readonly<Record<string, {
    infant?: Pick<IPlacement, "bench" | "lift"> & { infant: AutoMovieArchetypeInfant.IParams };
    /** Counter height 225 mm below the standing elbow, in metres. */
    laundry?: IPlacement & { counter: number; model: IAutoMovieModelDeclaration };
    /** Course height 100 mm below the waist, in metres. */
    brick?: IPlacement & { course: number; body: IAutoMovieBody };
  }>>;
}

/** Stand and take a prop from the bench before placing or cradling it. */
export function* householdPlacementCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  only?: (name: string) => boolean,
  stage?: householdPlacementCases.Placements,
): Generator<IMotionCaptureCase> {
  const turn = Quaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const location = { file: "packages/motions/src/executable/cases/householdPlacementCases.ts", line: 68, column: 9 };
  for (const body of bodies) {
    const bodyId = typeof body === "string" ? body : body.id;
    const suffix = bodies.length === 1 ? "" : `-${bodyId}`;
    for (const row of ["laundry", "brick", "infant"] as const) {
      const name = `household-${row}${suffix}`;
      if (only && !only(name)) continue;
      const compiler = new AutoMovieCompiler();
      try {
        const input = stage?.[bodyId]?.[row];
        if (!input && row === "infant")
          throw new Error(`${name} needs measured infant dimensions and masses, bench height and pickup lift.`);
        if (!input)
          throw new Error(`${name} needs its model, surface heights, pickup lift, setback and retreat.`);
        const { bench, lift } = input;
        const cradle = "infant" in input;
        const laundry = "counter" in input;
        if (laundry !== (row === "laundry") || cradle !== (row === "infant")) throw new Error(`Wrong surface for ${name}.`);
        const id = cradle ? "infant" : laundry ? "item" : "tool";
        const frame = {
          position: { x: -0.25, y: bench, z: 0.3 },
          rotation: laundry || cradle ? Quaternion.identity() : turn(90),
        };
        const prop = laundry || cradle
          ? AutoMovieMotionHumanObject.prop({
              id, location, frame,
              subject: cradle ? AutoMovieArchetypeInfant.create(input.infant) : input.model,
            })
          : rigidCaptureProp({ id, location, frame, points: {} }, "brick", input.body, [{
              id: "body", material: "wood", kind: "capsule", radius: 0.02, halfLength: 0.2 / 2 - 0.02,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: Quaternion.identity() },
            }], [
              toolCaseContact("base", "surface", { x: 0, y: 0, z: 0.02 },
                { x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }),
              toolCaseContact("grip", "handle", { x: 0, y: 0, z: -0.02 },
                { x: 0, y: 0, z: -1 }, { x: 0, y: 1, z: 0 },
                { grip: "power", aperture: 0.04, length: 0.1 }),
            ]);
        const model = prop.subject;
        if (model?.type !== "model" && model?.type !== "supplied-model")
          throw new Error(`Missing rigid model for ${name}.`);
        const taken = AutoMovieMotionHumanChain.subject("a").play({
          id: "stand", location, ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        }).play({
          id: "pickUp", location, ...AutoMovieMotionHumanHandling.pickUp({ prop: id, handle: cradle ? "seat" : "grip", hand: "right", lift, gripClosed: 0.15 }),
        });
        const asset = requireValue(compiler.model.prepare(model, laundry || cradle
          ? { tables: ["solids"], sites: [] }
          : { tables: ["solids", "site"], sites: ["base"] }));
        const { solids } = requireValue(asset.read({ type: "solids", state: {} }));
        if (!solids.length) throw new Error(`Missing ${row} display shapes.`);
        const basket = laundry ? { x: -0.15, y: input.counter + 0.05, z: 0.4 } : undefined;
        const composition = cradle
          ? taken.play({
              id: "holdInfant", location,
              ...AutoMovieMotionHumanTasks.holdInfant({
                prop: id, approachSeconds: 0.9, holdSeconds: 2, sway: { amplitude: 0.03, period: 1.2 },
              }),
            })
          : laundry
          ? taken.play({
              id: "loadLaundry", location,
              ...AutoMovieMotionHumanHousehold.loadLaundry({
                bundle: id, side: "right", baseSite: "face", setback: input.setback, retreat: input.retreat,
                receiving: { type: "world", transform: { position: basket!, rotation: turn(180) } },
                approachSeconds: 0.8, dwellSeconds: 0.3, retractSeconds: 0.6,
              }),
            })
          : taken.play({
              id: "setBrick", location,
              ...AutoMovieMotionHumanTasks.setBrick({
                brick: id, side: "right", beddingSite: "base", setback: input.setback, retreat: input.retreat,
                course: {
                  type: "world",
                  transform: {
                    position: { x: -0.15, y: input.course, z: 0.45 },
                    rotation: requireValue(asset.read({
                      type: "site", id: "base", state: {},
                      placement: AutoMovieGeometryTransform.of(frame.position, frame.rotation),
                    })).frame.rotation,
                  },
                },
                approachSeconds: 0.8, bedSeconds: 0.3, withdrawSeconds: 0.5,
              }),
            });
        const { source, bodies: cast } = capturePerformance({
          name, location, seed: "household", performers: [{ subject: "a", body }], composition, props: [prop],
        });
        const { motion } = compiler;
        const played = motion.author.prepare(source, { shapes: ["a"], keypoints: ["a"], polygon: ["a"] });
        const reader = requireValue(played);
        const verdicts = everydayVerdicts.standard({ motion, reader }, "a");
        const marks: [number, string][] = [];
        if (basket) {
          const time = readMotionFeatureInstant(reader, {
            type: "event", subject: "a", action: "loadLaundry", event: "loaded",
          });
          if (typeof time === "string") throw new Error(time);
          marks.push([time, "loaded"]);
          const gap = requireValue(motion.audit.compareFrames(reader, {
            first: { type: "root", entity: id }, second: { type: "point", point: basket },
            measure: "distance", at: { filmSecond: time },
          }));
          verdicts.push(everydayVerdicts.within("prop at its pose at loaded", gap.value, 0.01, "mm"));
        }
        const frameAt = (filmSecond: number) => requireValue(reader.prop(id, { filmSecond }));
        const points: IAutoMovieVector3[] = [];
        for (let tick = 0; reader.interval.start + tick / 24 <= reader.interval.end; ++tick)
          points.push(frameAt(reader.interval.start + tick / 24).position);
        yield captureFigures(compiler, reader, cast, {
          name, times: captureTimes(reader.interval, 0.25, marks), verdicts,
          diagnostics: played.warnings ?? [],
          solids: [{ id, shapes: solids, color: 0xb57020, frame: frameAt }],
          trails: [{ color: 0x40a040, points }],
          ...(laundry ? { boxes: [{
            centre: { x: -0.2, y: input.counter / 2, z: 0.55 },
            half: { x: 0.35, y: input.counter / 2, z: 0.25 }, color: 0x9aa4b0,
          }] } : {}),
        });
      } catch (error) {
        yield refusedCapture(name, error);
      } finally {
        compiler.close();
      }
    }
  }
}
