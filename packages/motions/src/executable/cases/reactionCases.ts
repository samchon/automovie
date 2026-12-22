import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieHumanInput,
  IAutoMovieMotionHumanPlay,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanReaction as Reaction } from "../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { captureBody } from "./captureBody";
import { captureFigures } from "./captureFigures";
import { capturePerformance } from "./capturePerformance";
import { requireValue } from "./requireValue";
import { captureTimes } from "./captureTimes";
import { readMotionFeatureInstant } from "./feature/readMotionFeatureInstant";
import { everydayVerdicts } from "./internal/everydayVerdicts";

interface IStaging {
  flinch?: Omit<Reaction.IFlinch, "target">;
  knockdown?: Reaction.IKnockdown;
}

/*
 * Capture cases of the reaction laws on the polygon man, each performed alone
 * from quiet standing and drawn every tenth of a second or denser, with the
 * peak of the reaction among the stills.
 *
 * Every case reports the largest range-of-motion overshoot (none). Beyond that:
 *
 * - `reaction-flinch-ahead` and `reaction-flinch-side`: a flinch from a threat
 *   ahead at head height and from one at the left; foot slip at most 5 mm, each
 *   planted foot within 5 mm of the floor, the head farther from the threat at
 *   the peak than at the start and moved no more than the law's size allows
 *   (its height above the hips times the lean's sine, plus the shift and 30 mm
 *   for the neck's duck), and each wrist before the face at the peak, within
 *   the cover's own reach of the face point (the forearm's radius, two fists
 *   and one hand).
 * - `reaction-stagger-back` and `reaction-stagger-side`: a 1 m/s push from the
 *   threat ahead and from the one at the left, caught by the stagger's
 *   recovery steps; foot slip at most 5 mm, each planted foot within 5 mm of
 *   the floor, the lowest point of the body's collision shapes never below the
 *   floor by more than 10 mm (a swinging foot clears it), and the hips carried
 *   away from the push along the floor by the end.
 * - `reaction-knockdown`: a knockdown from a blow ahead; the lowest point of the
 *   body's collision shapes never below the floor by more than 10 mm, the seat
 *   and the feet both within 10 mm of the floor as the seat lands, and the
 *   lowest point within 10 mm of the floor once the body lies.
 * Parameter bodies: The sweep bodies to run each case on; `m-average` when absent.
 * Returns: The cases.
 */
export function* reactionCases(
  bodies: readonly (string | IAutoMovieHumanInput)[] = ["m-average"],
  stage: IStaging = {},
): Generator<IMotionCaptureCase> {
  const location = { file: "packages/motions/src/executable/cases/reactionCases.ts", line: 93, column: 13 };
  for (const input of bodies) {
    const id = typeof input === "string" ? input : input.id;
    const suffix = bodies.length === 1 ? "" : `-${id}`;
    const compiler = new AutoMovieCompiler();
    try {
      const body = captureBody(input, location);
      const stature = compiler.model.product(body, { type: "bodyMeasure", name: "stature" });
      for (const [action, label] of [
        ["flinch", "ahead"], ["flinch", "side"],
        ["stagger", "back"], ["stagger", "side"], ["knockdown", ""],
      ] as const) {
        const name = `reaction-${action}${label ? "-" + label : ""}${suffix}`;
        try {
          const head = requireValue(stature) * 0.93;
          const at = label === "side" ? { x: 1, y: head, z: 0 } : { x: 0, y: head, z: 1 };
          const target = { kind: "point", at, frame: "world" } as const;
          let play: IAutoMovieMotionHumanPlay;
          if (action === "flinch") {
            const radius = compiler.model.product(body, { type: "bodyMeasure", name: "forearmRadius" });
            const hand = compiler.model.product(body, { type: "bodyMeasure", name: "hand" });
            if (!radius.success || !hand.success || !stage.flinch) {
              const errors = [...(radius.success ? [] : radius.errors), ...(hand.success ? [] : hand.errors)];
              yield {
                name, times: [], performers: [], diagnostics: errors,
                verdicts: [
                  ...errors.map((error) => ({ name: "cover measurements", passed: false, detail: JSON.stringify(error) })),
                  ...(stage.flinch ? [] : [{ name: "flinch pose", passed: false, detail: "Missing lean, shift, duck and cover goals." }]),
                ],
              };
              continue;
            }
            play = Reaction.flinch({ ...stage.flinch, target });
          } else if (action === "stagger") play = Reaction.stagger({ target, speed: 1 });
          else {
            if (!stage.knockdown) throw new Error("Missing knockdown seat, roll and hold durations.");
            play = Reaction.knockdown(stage.knockdown);
          }
          const { source, bodies: cast } = capturePerformance({
            name, location, seed: "reaction", performers: [{ subject: "a", body }],
            composition: AutoMovieMotionHumanChain.subject("a").play({ id: action, location, ...play }),
          });
          const { motion } = compiler;
          const played = motion.author.prepare(source, {
            shapes: ["a"], keypoints: ["a"], polygon: ["a"],
            frames: action === "flinch" ? [{ type: "site", performer: "a", path: ["face"] }] : [],
          });
          const reader = requireValue(played);
          const event = action === "flinch" ? "stroke" : action === "stagger" ? "caught" : "seated";
          const time = readMotionFeatureInstant(reader, { type: "event", action, subject: "a", event });
          if (typeof time === "string") throw new Error(time);
          const playback = { motion, reader };
          const verdicts = action === "knockdown"
            ? [everydayVerdicts.overshoot(playback, "a")]
            : everydayVerdicts.standard(playback, "a", "ground");
          if (action === "flinch") verdicts.push(...cover(playback, at, time));
          else {
            verdicts.push(...floor(playback, action === "knockdown" ? time : undefined));
            if (action === "stagger") {
              const bearing: Motion.IBearing = {
                type: "bearing", from: at, to: { x: 0, y: 0, z: 0 }, direction: "along",
              };
              const hips = (filmSecond: number) => requireValue(motion.audit.compareFrames(reader, {
                first: bearing, second: { type: "joint", performer: "a", path: ["hips"] },
                at: { filmSecond }, measure: "projection",
              })).value;
              const start = hips(reader.interval.start);
              const end = hips(reader.interval.end);
              verdicts.push({
                name: "hips carried away from the push by the end",
                passed: end > start, detail: `${start} to ${end} m along the push`,
              });
            }
          }
          yield captureFigures(compiler, reader, cast, {
            name, verdicts, targets: [{ at, radius: 0.04, color: 0xd04040 }],
            times: captureTimes(reader.interval, action === "knockdown" ? 0.1 : 0.05,
              [[time, action === "flinch" ? "peak" : event]]),
            diagnostics: played.warnings ?? [],
          });
        } catch (error) {
          yield {
            name, times: [], performers: [],
            verdicts: [{ name: "planned", passed: false, detail: String(error) }],
            ...(error instanceof AggregateError ? { diagnostics: error.errors } : {}),
          };
        }
      }
    } finally {
      compiler.close();
    }
  }
}

function floor(
  { motion, reader }: everydayVerdicts.IPlayback,
  seated?: number,
): IMotionCaptureCase.IVerdict[] {
  const checks: IMotionCaptureCase.IVerdict[] = [];
  function check(name: string, bones: Motion.IBoneExtent["bones"], filmSecond?: number): void {
    const result = motion.audit.boneExtent(reader, {
      subject: "a", bones, along: { x: 0, y: 1, z: 0 },
      at: filmSecond === undefined
        ? { interval: reader.interval, rate: { numerator: 120, denominator: 1 } }
        : { filmSecond },
    });
    if (!result.success) checks.push({ name, passed: false, detail: JSON.stringify(result.errors) });
    else {
      const height = result.value.min;
      checks.push({
        name, passed: height >= -0.01 && (filmSecond === undefined || height <= 0.01),
        detail: `lowest height ${height} m`,
      });
    }
  }
  check("deepest point below the floor", "all");
  if (seated !== undefined) {
    check("seat off the floor as it lands", ["hips", "leftUpperLeg", "rightUpperLeg"], seated);
    check("feet off the floor as the seat lands", [
      "leftLowerLeg", "rightLowerLeg", "leftFoot", "rightFoot", "leftToes", "rightToes",
    ], seated);
    check("lying body's lowest point off the floor", "all", reader.interval.end);
  }
  return checks;
}

function cover(
  { motion, reader }: everydayVerdicts.IPlayback,
  point: IAutoMovieVector3,
  peak: number,
): IMotionCaptureCase.IVerdict[] {
  const head = { type: "joint", performer: "a", path: ["head"] } as const;
  const gap = (filmSecond: number) => requireValue(motion.audit.compareFrames(reader, {
    first: head, second: { type: "point", point }, at: { filmSecond }, measure: "distance",
  })).value;
  const start = gap(reader.interval.start);
  const end = gap(peak);
  const travel = requireValue(motion.audit.compareFrames(reader, {
    first: head, second: head, firstAt: { filmSecond: reader.interval.start },
    at: { filmSecond: peak }, measure: "distance",
  })).value;
  const checks = [
    { name: "head farther from the threat at the peak", passed: end > start, detail: `${start} to ${end} m` },
    {
      name: "head travel at the peak", passed: false,
      detail: `${travel} m. Missing compiler limit for lean, hip shift and 30 mm neck allowance.`,
    },
  ];
  for (const side of ["left", "right"] as const) {
    const observe = (measure: "projection" | "distance") => requireValue(motion.audit.compareFrames(reader, {
      first: { type: "site", performer: "a", path: ["face"] },
      second: { type: "joint", performer: "a", path: [`${side}Hand`] },
      at: { filmSecond: peak }, measure,
    })).value;
    const ahead = observe("projection");
    checks.push(
      { name: `${side} wrist before the face at the peak`, passed: ahead > 0, detail: `${ahead} m ahead` },
      {
        name: `${side} wrist within cover reach`, passed: false,
        detail: `${observe("distance")} m. Missing compiler reach for forearm radius, two fists and hand length.`,
      },
    );
  }
  return checks;
}
