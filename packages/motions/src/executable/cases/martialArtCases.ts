import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCompilerMotion,
  IAutoMovieError,
  IAutoMovieHumanInput,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanMartialArt } from "../../templates/activity/sport/AutoMovieMotionHumanMartialArt";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureBody } from "./captureBody";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";
import { captureTimes } from "./captureTimes";
import { readMotionFeatureInstant } from "./feature/readMotionFeatureInstant";
import { everydayVerdicts } from "./internal/everydayVerdicts";
import { refusedCapture } from "./refusedCapture";
import { StanceVerdicts } from "./StanceVerdicts";

export namespace martialArtCases {
  type Form<K extends AutoMovieMotionHumanMartialArt.IForm["kind"]> =
    AutoMovieMotionHumanMartialArt.IForm & { kind: K };
  export interface IStage {
    horseStance?: Omit<Form<"horseStance">, "kind">;
    chokuZuki?: Omit<Form<"chokuZuki">, "kind">;
    taiChiPush?: Omit<Form<"taiChiPush">, "kind">;
  }
}

const LEGS: Record<
  AutoMovieHumanSide,
  readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone, AutoMovieHumanoidBone]
> = {
  left: ["leftUpperLeg", "leftLowerLeg", "leftFoot"],
  right: ["rightUpperLeg", "rightLowerLeg", "rightFoot"],
};

const X_AXIS: IAutoMovieCompilerMotion.IBearing = {
  type: "bearing",
  from: { x: 0, y: 0, z: 0 },
  to: { x: 1, y: 0, z: 0 },
  direction: "along",
};

/*
 * Capture cases of the martial-art techniques from quiet standing.
 *
 * Every case reports foot slip at most 5 mm and no range-of-motion overshoot.
 * Beyond that:
 *
 * - `martial-horseStance`: the feet within 20 mm of two shoulder widths apart
 *   and both knees bent below 165 degrees in the hold via compiler segment tilt;
 * - `martial-chokuZuki`: four punches counted via compiler `distancePeaks` on
 *   actual `fistLeft`/`fistRight` sites (no palm substitution), each fist at
 *   least 0.85 of its arm's reach from its shoulder at its peak, and each peak
 *   within 400 ms of its punch's start (VencesBrito et al. 2011);
 * - `martial-taiChiPush`: the palms at least 0.6 of the arm ahead of their
 *   shoulders at the push's end, and no palm faster than 0.5 m/s via compiler
 *   `peakSpeed` at 24 Hz.
 */
export function* martialArtCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: martialArtCases.IStage = {},
): Iterable<IMotionCaptureCase> {
  const location = { file: "packages/motions/src/executable/cases/martialArtCases.ts", line: 70, column: 13 };
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const body = captureBody(input, location);
      for (const kind of ["horseStance", "chokuZuki", "taiChiPush"] as const) {
        const name = `martial-${kind}${suffix}`;
        const form: AutoMovieMotionHumanMartialArt.IForm | undefined = kind === "horseStance"
          ? (stage.horseStance ? { ...stage.horseStance, kind: "horseStance" } : undefined)
          : kind === "chokuZuki"
            ? (stage.chokuZuki ? { ...stage.chokuZuki, kind: "chokuZuki" } : undefined)
            : (stage.taiChiPush ? { ...stage.taiChiPush, kind: "taiChiPush" } : undefined);
        if (!form) {
          yield refusedCapture(name, `Missing authored ${kind} stance, target, timings and postures.`);
          continue;
        }
        try {
          const { source, bodies: cast } = capturePerformance({
            name, location, seed: "martial",
            performers: [{ subject: "a", body }],
            composition: AutoMovieMotionHumanChain.subject("a").play({
              id: "martialArt", location,
              ...AutoMovieMotionHumanMartialArt.martialArt(form),
            }),
          });
          const { motion } = compiler;
          const frames: readonly IAutoMoviePerformanceReader.IFrameRequest[] = kind === "taiChiPush"
            ? [
                { type: "site", performer: "a", path: ["palmLeft"] },
                { type: "site", performer: "a", path: ["palmRight"] },
              ]
            : kind === "chokuZuki"
              ? [
                  { type: "site", performer: "a", path: ["fistLeft"] },
                  { type: "site", performer: "a", path: ["fistRight"] },
                ]
              : [];
          const played = motion.author.prepare(source, {
            shapes: ["a"], keypoints: ["a"], polygon: ["a"], frames,
          });
          const reader = requireValue(played);
          const ready = readMotionFeatureInstant(reader, { type: "event", action: "martialArt", subject: "a", event: "ready" });
          if (typeof ready === "string") throw new Error(ready);
          const relax = readMotionFeatureInstant(reader, { type: "event", action: "martialArt", subject: "a", event: "relax" });
          if (typeof relax === "string") throw new Error(relax);
          const mid = (ready + relax) / 2;
          const playback: everydayVerdicts.IPlayback = { motion, reader };
          const verdicts: IMotionCaptureCase.IVerdict[] = [
            ...everydayVerdicts.standard(playback, "a"),
          ];
          const diagnostics: IAutoMovieError[] = [...(played.warnings ?? [])];
          switch (kind) {
            case "horseStance": {
              const shoulderHalfWidth = requireValue(
                compiler.model.product(body, { type: "bodyMeasure", name: "shoulderHalfWidth" }),
              );
              const leftX = requireValue(motion.audit.compareFrames(reader, {
                first: X_AXIS,
                second: { type: "joint", performer: "a", path: ["leftFoot"] },
                measure: "projection",
                at: { filmSecond: mid },
              })).value;
              const rightX = requireValue(motion.audit.compareFrames(reader, {
                first: X_AXIS,
                second: { type: "joint", performer: "a", path: ["rightFoot"] },
                measure: "projection",
                at: { filmSecond: mid },
              })).value;
              verdicts.push(
                everydayVerdicts.within(
                  "feet off two shoulder widths apart",
                  Math.abs(Math.abs(leftX - rightX) - 4 * shoulderHalfWidth),
                  0.02,
                  "mm",
                ),
              );
              for (const side of ["left", "right"] as const) {
                const knee = StanceVerdicts.included(playback, "a", ...LEGS[side], { filmSecond: mid });
                verdicts.push({
                  name: `${side} knee bent below 165 deg`,
                  passed: knee < 165,
                  detail: `${knee.toFixed(1)} deg`,
                });
              }
              break;
            }
            case "chokuZuki": {
              const upperArm = requireValue(compiler.model.product(body, { type: "bodyMeasure", name: "upperArm" }));
              const forearm = requireValue(compiler.model.product(body, { type: "bodyMeasure", name: "forearm" }));
              const arm = upperArm + forearm;
              const peaksResult = motion.audit.distancePeaks(reader, {
                pairs: [
                  {
                    first: { type: "site", performer: "a", path: ["fistLeft"] },
                    second: { type: "joint", performer: "a", path: ["leftUpperArm"] },
                  },
                  {
                    first: { type: "site", performer: "a", path: ["fistRight"] },
                    second: { type: "joint", performer: "a", path: ["rightUpperArm"] },
                  },
                ],
                at: { interval: { start: ready, end: relax }, rate: { numerator: 96, denominator: 1 } },
                above: 0.6 * arm,
              });
              if (!peaksResult.success) {
                diagnostics.push(...peaksResult.errors, ...(peaksResult.warnings ?? []));
                const detail = JSON.stringify(peaksResult.errors);
                verdicts.push(
                  { name: "four punches", passed: false, detail },
                  { name: "fist short of 0.85 reach at its peak", passed: false, detail },
                  { name: "each punch peaks within 400 ms of its start", passed: false, detail },
                );
                break;
              }
              diagnostics.push(...(peaksResult.warnings ?? []));
              const peaks = peaksResult.value;
              verdicts.push({
                name: "four punches",
                passed: peaks.length === 4,
                detail: `${peaks.length} fist extensions`,
              });
              const short = Math.max(0, ...peaks.map((p) => 0.85 * arm - p.value));
              verdicts.push(
                everydayVerdicts.within("fist short of 0.85 reach at its peak", short, 0, "mm"),
              );
              const missingStarts: string[] = [];
              const reversedPeaks: string[] = [];
              let worst = -Infinity;
              for (const [index, peak] of peaks.entries()) {
                const start: number | string = index === 0 ? ready : readMotionFeatureInstant(reader, {
                  type: "event",
                  action: "martialArt",
                  subject: "a",
                  event: `draw${index}`,
                });
                if (typeof start !== "number") {
                  missingStarts.push(`draw${index}: ${start}`);
                  continue;
                }
                const elapsed = peak.filmSecond - start;
                if (elapsed < 0) {
                  reversedPeaks.push(`punch ${index + 1} (${(elapsed * 1000).toFixed(0)} ms)`);
                  continue;
                }
                worst = Math.max(worst, elapsed);
              }
              const timingFailed = missingStarts.length > 0 || reversedPeaks.length > 0;
              verdicts.push({
                name: "each punch peaks within 400 ms of its start",
                passed: peaks.length > 0 && !timingFailed && worst <= 0.4,
                detail: missingStarts.length > 0
                  ? `missing start: ${missingStarts.join("; ")}`
                  : reversedPeaks.length > 0
                    ? `peak preceded start: ${reversedPeaks.join("; ")}`
                    : peaks.length === 0
                      ? "no fist extensions"
                      : `${(worst * 1000).toFixed(0)} ms worst`,
              });
              break;
            }
            case "taiChiPush": {
              const upperArm = requireValue(compiler.model.product(body, { type: "bodyMeasure", name: "upperArm" }));
              const forearm = requireValue(compiler.model.product(body, { type: "bodyMeasure", name: "forearm" }));
              const arm = upperArm + forearm;
              const end = readMotionFeatureInstant(reader, { type: "event", action: "martialArt", subject: "a", event: "stroke" });
              if (typeof end === "string") throw new Error(end);
              let ahead = Infinity;
              for (const side of ["left", "right"] as const) {
                const depth = requireValue(motion.audit.compareFrames(reader, {
                  first: { type: "joint", performer: "a", path: [`${side}UpperArm`] },
                  second: { type: "site", performer: "a", path: [side === "left" ? "palmLeft" : "palmRight"] },
                  measure: "depth",
                  at: { filmSecond: end },
                })).value;
                ahead = Math.min(ahead, depth);
              }
              verdicts.push({
                name: "palms 0.6 arm ahead of the shoulders at the push's end",
                passed: ahead >= 0.6 * arm,
                detail: `${(ahead * 1000).toFixed(1)} mm (want ${(0.6 * arm * 1000).toFixed(1)} mm)`,
              });
              const fastest = requireValue(motion.audit.peakSpeed(reader, {
                frames: [
                  { type: "site", performer: "a", path: ["palmLeft"] },
                  { type: "site", performer: "a", path: ["palmRight"] },
                ],
                at: { interval: reader.interval, rate: { numerator: 24, denominator: 1 } },
              })).value;
              verdicts.push({
                name: "palms no faster than 0.5 m/s",
                passed: fastest <= 0.5,
                detail: `${fastest.toFixed(2)} m/s`,
              });
              break;
            }
          }
          yield captureFigures(compiler, reader, cast, {
            name, verdicts,
            times: captureTimes(reader.interval, 0.1, [[ready, "ready"], [relax, "relax"]]),
            diagnostics,
          });
        } catch (error) {
          yield {
            ...refusedCapture(name, error),
            ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
          };
        }
      }
    } finally {
      compiler.close();
    }
  }
}
