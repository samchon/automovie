import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerMotion,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShapeCapsule,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import { handlingGraspClearance } from "./handlingGraspClearance";

/** The thumb starts at the metacarpal. Other digits start at the proximal joint. */
const DIGITS: readonly (readonly AutoMovieHumanoidBone[])[] = [
  ["rightThumbMetacarpal", "rightThumbProximal", "rightThumbDistal"],
  ["rightIndexProximal", "rightIndexIntermediate", "rightIndexDistal"],
  ["rightMiddleProximal", "rightMiddleIntermediate", "rightMiddleDistal"],
  ["rightRingProximal", "rightRingIntermediate", "rightRingDistal"],
  ["rightLittleProximal", "rightLittleIntermediate", "rightLittleDistal"],
];

const hand = { type: "joint", performer: "a", path: ["rightHand"] } as const;
const thumb = { type: "site", performer: "a", path: ["thumbTipRight"] } as const;
const index = { type: "site", performer: "a", path: ["indexTipRight"] } as const;
const left = { type: "joint", performer: "a", path: ["leftFoot"] } as const;
const right = { type: "joint", performer: "a", path: ["rightFoot"] } as const;

interface IGrasp {
  up: IAutoMovieMotionInterval;
  down: IAutoMovieMotionInterval;
  closed: number;
  lifted: number;
  placed: number;
  target: IAutoMovieRigidTransform;
  glass: IAutoMoviePhysicalShapeCapsule;
}

/** Judge the grasp using the same retained performance as the displayed carry. */
export function handlingGraspVerdicts(
  motion: IAutoMovieCompilerMotion,
  performance: IAutoMoviePerformanceReader,
  { up, down, closed, lifted, placed, target, glass }: IGrasp,
): IMotionCaptureCase.IVerdict[] {
  function peak(request: IAutoMovieCompilerMotion.IFrameComparison): IAutoMovieCompilerMotion.IPeak {
    const result = motion.audit.compareFrames(performance, request);
    if (!result.success) throw new AggregateError(result.errors, "Cannot compare grasp frames.");
    return result.value;
  }

  const bottle = { type: "root", entity: "bottle" } as const;
  const world = { type: "world", transform: target } as const;
  const rate = { numerator: 24, denominator: 1 };
  const aperture = peak({
    first: thumb, second: index, measure: "distance",
    at: { interval: { start: up.start, end: closed }, rate: { numerator: 240, denominator: 1 } },
  });
  const share = (aperture.filmSecond - up.start) / (closed - up.start);
  const gaps = DIGITS.map((bones) => {
    const gap = motion.audit.rigidGap(performance, {
      subject: "a", prop: "bottle", shape: glass, bones, instant: { filmSecond: closed },
    });
    if (!gap.success) throw new AggregateError(gap.errors, "Cannot measure digit contact.");
    return gap.value;
  });
  const carried = peak({
    first: bottle, second: hand, measure: "drift",
    at: { interval: { start: closed, end: placed }, rate },
  }).value;
  const at = { filmSecond: performance.interval.end };
  const miss = peak({ first: bottle, second: world, measure: "distance", at }).value;
  const tilt = peak({ first: bottle, second: world, measure: "tilt", at }).value;
  const slip = Math.max(...[up, down].flatMap((interval) =>
    [left, right].map((first) => peak({
      first, second: world, measure: "drift", at: { interval, rate },
    }).value),
  ));
  return [
    ...handlingGraspClearance(motion, performance, glass, up, [closed, lifted, up.start + 0.744]),
    {
      name: "peak aperture inside 60-70 % of the transport (Jeannerod 1984)",
      passed: share >= 0.6 && share <= 0.7,
      detail: `${(share * 100).toFixed(1)} % at ${(aperture.value * 1000).toFixed(1)} mm`,
    },
    {
      name: "each digit within 2 mm of the bottle, none entering",
      passed: gaps.every(
        (g: number): boolean => g >= -0.001 && g <= 0.002,
      ),
      detail:
        gaps
          .map((g: number): string => `${(g * 1000).toFixed(1)}`)
          .join(", ") + " mm (thumb to little)",
    },
    {
      name: "the bottle within 1 mm of its grip through the carry",
      passed: carried <= 0.001,
      detail: `${(carried * 1000).toFixed(2)} mm`,
    },
    {
      name: "put down within 1 mm of its place",
      passed: miss <= 0.001,
      detail: `${(miss * 1000).toFixed(2)} mm`,
    },
    {
      name: "put down upright within 1 degree",
      passed: tilt <= 1,
      detail: `${tilt.toFixed(2)} deg`,
    },
    {
      name: "ankles move at most 5 mm while handling",
      passed: slip <= 0.005,
      detail: `${(slip * 1000).toFixed(2)} mm`,
    },
  ];
}

export namespace handlingGraspVerdicts {
  /** Ask for the moving frame of each endpoint and the segments used by contact probes. */
  export const demand: IAutoMoviePerformanceReader.IRequest = {
    keypoints: ["a"], shapes: ["a"], frames: [hand, thumb, index, left, right],
  };
}
