import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanRacketPosition,
  AutoMovieMotionHumanRacketStroke,
  IAutoMovieHumanInput,
  IAutoMovieMotionPerformance,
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

type Kind = AutoMovieMotionHumanRacketPosition | AutoMovieMotionHumanRacketStroke;

export namespace racketCases {
  export interface IEntry {
    params: Parameters<typeof AutoMovieMotionHumanSport.racket>[0];
    props?: readonly IAutoMovieMotionPerformance.IProp[];
  }
  export type IStage = Partial<Record<Kind, IEntry>>;
}

const LOCATION = {
  file: "packages/motions/src/executable/cases/racketCases.ts",
  line: 33,
  column: 3,
} as const;

const STROKES: readonly AutoMovieMotionHumanRacketStroke[] = [
  "tennisServe",
  "tennisForehand",
  "tennisBackhand",
  "tennisVolley",
  "badmintonLunge",
  "badmintonClear",
  "tableTennisTopspin",
  "squashDrive",
  "padelGlassReturn",
];

const KINDS: readonly Kind[] = ["readyPosition", "splitStep", "golfAddress", ...STROKES];

const STROKE_CUES = { ready: "ready", from: "strokeStart", contact: "stroke", through: "strokeEnd" };
const POSITION_CUES: Record<AutoMovieMotionHumanRacketPosition, typeof STROKE_CUES> = {
  readyPosition: { ready: "ready", from: "ready", contact: "ready", through: "relax" },
  splitStep: { ready: "takeoff", from: "takeoff", contact: "landed", through: "settled" },
  golfAddress: { ready: "ready", from: "strokeStart", contact: "ready", through: "strokeEnd" },
};

const FOOT_SITES = ["heelLeft", "ballLeft", "toeLeft", "heelRight", "ballRight", "toeRight"] as const;

/*
 * Capture cases of the racket and golf positions and the court strokes from
 * quiet standing.
 */
export function* racketCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: racketCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const subject = captureBody(input, LOCATION);
      const m = requireValue(compiler.model.product(subject, { type: "measure" }));
      const profile = requireValue(compiler.model.product(subject, { type: "profile" }));
      const allBones = profile.segments.map((s) => s.bone) as [AutoMovieHumanoidBone, ...AutoMovieHumanoidBone[]];

      for (const kind of KINDS) {
        const name: string = `racket-${kind}${suffix}`;
        const refusals: IMotionCaptureCase[] = [];
        const built = FamilyCaseKit.attempt(refusals, name, (): IMotionCaptureCase => {
          const entry = need(stage[kind], `${name} needs authored racket staging and equipment.`);
          const { result, bodies: cast } = FamilyCaseKit.prepare(
            compiler,
            {
              name,
              seed: "racket",
              location: LOCATION,
              props: [...(entry.props ?? [])],
              performers: [{ subject: "a", body: subject }],
              composition: AutoMovieMotionHumanChain.subject("a").play({
                id: "racket",
                location: LOCATION,
                ...AutoMovieMotionHumanSport.racket(entry.params),
              }),
            },
            {
              shapes: ["a"],
              keypoints: ["a"],
              polygon: ["a"],
              frames: [
                { type: "joint", performer: "a", path: ["leftHand"] },
                { type: "joint", performer: "a", path: ["rightHand"] },
                { type: "joint", performer: "a", path: ["leftFoot"] },
                { type: "joint", performer: "a", path: ["rightFoot"] },
                { type: "joint", performer: "a", path: ["leftUpperArm"] },
                { type: "joint", performer: "a", path: ["rightUpperArm"] },
                { type: "joint", performer: "a", path: ["neck"] },
                { type: "joint", performer: "a", path: ["hips"] },
                ...FOOT_SITES.map((s): IAutoMoviePerformanceReader.IFrameRequest => ({ type: "site", performer: "a", path: [s] })),
              ],
            },
          );
          if (!result.success) return FamilyCaseKit.partial(compiler, name, result, cast);
          const reader = result.value;
          const motion = compiler.motion;
          const cues = POSITION_CUES[kind as AutoMovieMotionHumanRacketPosition] ?? STROKE_CUES;
          const event = (cue: string): number => TouchVerdicts.event(reader, "a", cue, "racket");
          const ready = event(cues.ready);
          const strokeStart = event(cues.from);
          const stroke = event(cues.contact);
          const strokeEnd = event(cues.through);
          const relax = kind === "splitStep" ? reader.interval.end : event("relax");
          const at = (t: number, bone: AutoMovieHumanoidBone): IAutoMovieVector3 => {
            const sample = requireValue(reader.read({ filmSecond: t }));
            const found = sample.performers.find((row) => row.id === "a")?.frames.find(
              (f) => f.type === "joint" && f.path[0] === bone,
            );
            if (found === undefined) throw new Error(`Missing joint ${bone} at ${t} s.`);
            return found.world.translation;
          };
          const width = (t: number): number => Math.abs(at(t, "leftFoot").x - at(t, "rightFoot").x);
          const verdicts: IMotionCaptureCase.IVerdict[] = [...everydayVerdicts.standard({ motion, reader }, "a")];

          switch (kind) {
            case "tennisServe":
            case "tennisForehand":
            case "tennisBackhand":
            case "tennisVolley":
            case "badmintonLunge":
            case "badmintonClear":
            case "tableTennisTopspin":
            case "squashDrive":
            case "padelGlassReturn": {
              const deepest = FamilyCaseKit.lowest(
                { motion, reader },
                "a",
                allBones,
                { interval: reader.interval, rate: { numerator: 96, denominator: 1 } },
              );
              verdicts.push(everydayVerdicts.within("deepest point below the floor", Math.max(0, -deepest), 0.01, "mm"));
              const peak = requireValue(motion.peakSpeed(reader, {
                frames: [{ type: "joint", performer: "a", path: ["rightHand"] }],
                at: { interval: reader.interval, rate: { numerator: 240, denominator: 1 } },
              }));
              verdicts.push({
                name: "racket wrist fastest inside the swing (strokeStart to strokeEnd)",
                passed: peak.filmSecond >= strokeStart && peak.filmSecond <= strokeEnd,
                detail: `${peak.value.toFixed(2)} m/s at ${peak.filmSecond.toFixed(3)} s, swing ${strokeStart.toFixed(3)} to ${strokeEnd.toFixed(3)} s, contact ${stroke.toFixed(3)} s`,
              });
              break;
            }
            case "readyPosition": {
              const mid = (ready + relax) / 2;
              verdicts.push(
                everydayVerdicts.within(
                  "fists apart on the handle",
                  AutoMovieGeometryVector3.distance(at(mid, "leftHand"), at(mid, "rightHand")),
                  1.5 * m.hand,
                  "mm",
                ),
                {
                  name: "feet three half shoulder widths apart",
                  passed: width(mid) >= 3 * m.shoulderHalfWidth,
                  detail: `${(width(mid) * 1000).toFixed(1)} mm`,
                },
              );
              break;
            }
            case "splitStep": {
              const peak = (strokeStart + stroke) / 2;
              const sample = requireValue(reader.read({ filmSecond: peak }));
              const actorFrames = sample.performers.find((row) => row.id === "a")?.frames ?? [];
              let low = Infinity;
              for (const s of FOOT_SITES) {
                const found = actorFrames.find((f) => f.type === "site" && f.path[0] === s);
                if (found !== undefined) low = Math.min(low, found.world.translation.y);
              }
              verdicts.push({
                name: "both soles off the floor at the hop's peak",
                passed: low > 0.005,
                detail: `${(low * 1000).toFixed(1)} mm`,
              });
              const deepest = FamilyCaseKit.lowest(
                { motion, reader },
                "a",
                allBones,
                { interval: reader.interval, rate: { numerator: 96, denominator: 1 } },
              );
              verdicts.push(everydayVerdicts.within("deepest point below the floor", Math.max(0, -deepest), 0.01, "mm"));
              const gained = width(strokeEnd) - width(strokeStart);
              verdicts.push({
                name: "stance wider after the landing",
                passed: gained >= 0.8 * m.shoulderHalfWidth,
                detail: `${(gained * 1000).toFixed(1)} mm`,
              });
              break;
            }
            case "golfAddress": {
              const mid = ready;
              const trunk = AutoMovieGeometryVector3.subtract(at(mid, "neck"), at(mid, "hips"));
              const lean = (Math.acos(trunk.y / AutoMovieGeometryVector3.length(trunk)) * 180) / Math.PI;
              verdicts.push({
                name: "trunk 25 to 45 deg from the vertical",
                passed: lean >= 25 && lean <= 45,
                detail: `${lean.toFixed(1)} deg`,
              });
              const shoulders = AutoMovieGeometryVector3.scale(
                AutoMovieGeometryVector3.add(at(mid, "leftUpperArm"), at(mid, "rightUpperArm")),
                0.5,
              );
              const hands = AutoMovieGeometryVector3.scale(
                AutoMovieGeometryVector3.add(at(mid, "leftHand"), at(mid, "rightHand")),
                0.5,
              );
              verdicts.push(
                everydayVerdicts.within(
                  "hands off the line under the shoulders",
                  Math.hypot(hands.x - shoulders.x, hands.z - shoulders.z),
                  0.1,
                  "mm",
                ),
              );
              let waggles = 0;
              let prev = at(strokeStart, "rightHand").z;
              let rising = false;
              for (let t = strokeStart + 1 / 96; t <= strokeEnd + 1e-9; t += 1 / 96) {
                const z = at(Math.min(t, strokeEnd), "rightHand").z;
                if (z > prev) rising = true;
                else if (rising && z < prev) {
                  waggles++;
                  rising = false;
                }
                prev = z;
              }
              verdicts.push({ name: "two waggles", passed: waggles === 2, detail: `${waggles} forward extremes` });
              break;
            }
          }
          return FamilyCaseKit.figures(compiler, reader, cast, {
            name,
            times: TouchVerdicts.times(
              reader.interval,
              0.1,
              ready === stroke ? [[ready, cues.ready]] : [[ready, cues.ready], [stroke, cues.contact]],
            ),
            verdicts,
            diagnostics: result.warnings ?? [],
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
