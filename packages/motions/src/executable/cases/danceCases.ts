import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanInput,
  IAutoMoviePerformanceReader,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanWorkout } from "../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";
import { TouchVerdicts } from "./TouchVerdicts";
import { captureBody } from "./captureBody";
import { need } from "./feature/need";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { requireValue } from "./requireValue";

type DanceKind = "spin" | "underarmTurn" | "bounce" | "sway" | "stepTouch" | "boxStep";

export namespace danceCases {
  export type IStage = Partial<Record<DanceKind, AutoMovieMotionHumanWorkout.IDance>>;
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/danceCases.ts",
  line: 30,
  column: 3,
} as const;

const TURN_BEATS = 4;

/*
 * Capture cases of the solo dance steps, eight beats (four for turns) at 120 bpm
 * from quiet standing.
 */
export function* danceCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: danceCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  const frame: number = 1 / 24;
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const subject = captureBody(input, LOCATION);
      const measure = requireValue(compiler.model.product(subject, { type: "measure" }));

      for (const kind of ["spin", "underarmTurn"] as const) {
        const name: string = `dance-${kind}${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const params = need(stage[kind], `${kind} dance case needs authored beat sequence and tempo.`);
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
            compiler,
            {
              name,
              seed: "dance",
              location: LOCATION,
              performers: [{ subject: "a", body: subject }],
              composition: AutoMovieMotionHumanChain.subject("a").play({
                id: "dance",
                location: LOCATION,
                ...AutoMovieMotionHumanWorkout.dance(params),
              }),
            },
            {
              shapes: ["a"],
              keypoints: ["a"],
              polygon: ["a"],
              frames: [
                { type: "joint", performer: "a", path: ["head"] },
                { type: "joint", performer: "a", path: ["hips"] },
                { type: "joint", performer: "a", path: ["leftHand"] },
                { type: "joint", performer: "a", path: ["rightHand"] },
                { type: "joint", performer: "a", path: ["leftFoot"] },
                { type: "site", performer: "a", path: ["ballLeft"] },
              ],
            },
          );
          const landings: number[] = [];
          for (let k: number = 1; k <= TURN_BEATS; k++)
            landings.push(TouchVerdicts.event(reader, "a", `step${k}`, "dance"));
          const falls: number[] = footfalls(reader, ["leftFoot"]);
          const yaw = (t: number, bone: AutoMovieHumanoidBone): number => {
            const ahead = AutoMovieGeometryQuaternion.rotateVector(
              readJoint(reader, t, bone).world.rotation,
              { x: 0, y: 0, z: 1 },
            );
            return (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI;
          };
          const lead: number = Math.min(
            ...landings.slice(0, -1).map((t: number): number => {
              const ahead = yaw(t, "head") - yaw(t, "hips");
              return -(((ahead % 360) + 540) % 360 - 180);
            }),
          );
          const free: readonly ("leftHand" | "rightHand")[] =
            kind === "spin" ? ["leftHand", "rightHand"] : ["leftHand"];
          const carried: number = Math.min(
            ...landings.slice(0, -1).flatMap((t: number): number[] => {
              const hips = readJoint(reader, t, "hips").world;
              const forward = AutoMovieGeometryQuaternion.rotateVector(hips.rotation, { x: 0, y: 0, z: 1 });
              return free.map((hand): number => {
                const at = readJoint(reader, t, hand).world.translation;
                return (
                  (at.x - hips.translation.x) * forward.x +
                  (at.y - hips.translation.y) * forward.y +
                  (at.z - hips.translation.z) * forward.z
                );
              });
            }),
          );
          const late: number = falls.length === 0
            ? Infinity
            : Math.max(...landings.map((b) => Math.min(...falls.map((t) => Math.abs(t - b)))));
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: TouchVerdicts.times(
              reader.interval,
              0.125,
              landings.map((t, i): [number, string] => [t, `step${i + 1}`]),
            ),
            verdicts: [
              ...everydayVerdicts.standard({ motion, reader }, "a"),
              {
                name: "a stepping footfall within one frame of every landing",
                passed: late <= frame + 1e-9,
                detail: `${(late * 1000).toFixed(1)} ms (limit ${(frame * 1000).toFixed(1)} ms)`,
              },
              {
                name: "one stepping footfall a landing",
                passed: falls.length === landings.length,
                detail: `${falls.length} footfalls for ${landings.length} landings`,
              },
              {
                name: "the head leads the turn at every landing but the last",
                passed: lead >= 5,
                detail: `${lead.toFixed(1)} deg (at least 5.0 deg)`,
              },
              {
                name: "each free hand is carried before the hips at every landing but the last",
                passed: carried >= measure.forearm,
                detail: `${(carried * 1000).toFixed(1)} mm (at least a forearm, ${(measure.forearm * 1000).toFixed(1)} mm)`,
              },
            ],
            diagnostics: warnings,
          });
        });
        if (built !== null) yield built;
        else yield* refusals;
      }

      for (const kind of ["bounce", "sway", "stepTouch", "boxStep"] as const) {
        const name: string = `dance-${kind}${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const params = need(stage[kind], `${kind} dance case needs authored beat sequence and tempo.`);
          const { motion, reader, bodies: cast, warnings } = FamilyCaseKit.perform(
            compiler,
            {
              name,
              seed: "dance",
              location: LOCATION,
              performers: [{ subject: "a", body: subject }],
              composition: AutoMovieMotionHumanChain.subject("a").play({
                id: "dance",
                location: LOCATION,
                ...AutoMovieMotionHumanWorkout.dance(params),
              }),
            },
            {
              shapes: ["a"],
              keypoints: ["a"],
              polygon: ["a"],
              frames: [
                { type: "joint", performer: "a", path: ["hips"] },
                { type: "joint", performer: "a", path: ["leftFoot"] },
                { type: "joint", performer: "a", path: ["rightFoot"] },
                { type: "site", performer: "a", path: ["ballLeft"] },
                { type: "site", performer: "a", path: ["ballRight"] },
              ],
            },
          );
          const beats: number[] = [];
          for (let k: number = 1; k <= 8; k++)
            beats.push(TouchVerdicts.event(reader, "a", `beat${k}`, "dance"));
          const grid: number[] = [];
          for (let t: number = reader.interval.start; t <= reader.interval.end + 1e-9; t += 1 / 96)
            grid.push(Math.min(t, reader.interval.end));
          function extremes(measureFn: (t: number) => number, sign: 1 | -1): number[] {
            const v = grid.map((t) => sign * measureFn(t));
            const found: number[] = [];
            for (let i = 1; i + 1 < v.length; i++)
              if (v[i]! < v[i - 1]! && v[i]! <= v[i + 1]!) found.push(grid[i]!);
            return found;
          }
          function worst(found: readonly number[], of: readonly number[]): number {
            return of.length === 0
              ? Infinity
              : Math.max(...of.map((b) => Math.min(...found.map((t) => Math.abs(t - b)), Infinity)));
          }
          const verdicts: IMotionCaptureCase.IVerdict[] = [...everydayVerdicts.standard({ motion, reader }, "a")];
          const timed = (label: string, value: number): void => {
            verdicts.push({
              name: label,
              passed: value <= frame + 1e-9,
              detail: `${(value * 1000).toFixed(1)} ms (limit ${(frame * 1000).toFixed(1)} ms)`,
            });
          };
          switch (kind) {
            case "bounce":
              timed(
                "hips lowest within one frame of every beat",
                worst(extremes((t) => readJoint(reader, t, "hips").world.translation.y, 1), beats),
              );
              break;
            case "sway": {
              const x = (t: number) => readJoint(reader, t, "hips").world.translation.x;
              timed("hips at a side within one frame of a beat", worst(beats, [...extremes(x, 1), ...extremes(x, -1)]));
              break;
            }
            case "stepTouch":
            case "boxStep": {
              const falls = footfalls(reader, ["leftFoot", "rightFoot"]);
              timed("every footfall within one frame of a beat", falls.length === 0 ? Infinity : worst(beats, falls));
              verdicts.push({
                name: "a footfall on every beat",
                passed: falls.length === beats.length,
                detail: `${falls.length} footfalls for ${beats.length} beats`,
              });
              break;
            }
          }
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: TouchVerdicts.times(
              reader.interval,
              0.125,
              beats.map((t, i): [number, string] => [t, `beat${i + 1}`]),
            ),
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

function readJoint(
  reader: IAutoMoviePerformanceReader,
  filmSecond: number,
  bone: AutoMovieHumanoidBone,
): IAutoMoviePerformanceReader.IFrame {
  const sample = requireValue(reader.read({ filmSecond }));
  const frame = sample.performers.find((actor) => actor.id === "a")?.frames.find(
    (f) => f.type === "joint" && f.path.length === 1 && f.path[0] === bone,
  );
  if (frame === undefined) throw new Error(`Missing joint frame ${bone} at ${filmSecond} s.`);
  return frame;
}

function readSite(
  reader: IAutoMoviePerformanceReader,
  filmSecond: number,
  site: string,
): IAutoMovieVector3 {
  const sample = requireValue(reader.read({ filmSecond }));
  const frame = sample.performers.find((actor) => actor.id === "a")?.frames.find(
    (f) => f.type === "site" && f.path.length === 1 && f.path[0] === site,
  );
  if (frame === undefined) throw new Error(`Missing site frame ${site} at ${filmSecond} s.`);
  return frame.world.translation;
}

function footfalls(
  reader: IAutoMoviePerformanceReader,
  feet: readonly ("leftFoot" | "rightFoot")[],
): number[] {
  const falls: number[] = [];
  const state = feet.map((foot) => ({
    foot,
    ball: foot === "leftFoot" ? "ballLeft" : "ballRight",
    moving: false,
    prior: undefined as IAutoMovieVector3 | undefined,
    ankle: undefined as IAutoMovieVector3 | undefined,
  }));
  for (let t: number = reader.interval.start; t <= reader.interval.end + 1e-9; t += 1 / 96) {
    const time = Math.min(t, reader.interval.end);
    for (const s of state) {
      const point = readSite(reader, time, s.ball);
      const joint = readJoint(reader, time, s.foot).world.translation;
      if (s.prior !== undefined && AutoMovieGeometryVector3.distance(s.prior, point) > 0.001)
        s.moving = true;
      else if (s.moving && s.ankle !== undefined && AutoMovieGeometryVector3.distance(s.ankle, joint) <= 0.001) {
        falls.push(time);
        s.moving = false;
      }
      s.prior = point;
      s.ankle = joint;
    }
  }
  return falls;
}
