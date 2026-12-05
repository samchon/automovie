import type { IAutoMovieMotionHumanArmClearance } from "@automovie/interface";

/**
 * The most a clearing turns either freedom from the given arm, degrees
 * (provisional: beyond it the arm is no longer the carry's).
 */
const SPAN: number = 40;

/**
 * The step a direction is scanned in for its first clear turn, degrees
 * (provisional: a few centimetres at the hand).
 */
const STEP: number = 5;

/**
 * The room over its allowance a clearing leaves, degrees (provisional: a
 * twentieth of a degree, a quarter of a millimetre at the elbow).
 */
const TOLERANCE: number = 0.05;

/**
 * The bisections that find the least clear turn inside one step: eight halve it
 * to 1/256 of the step, a fiftieth of a degree (provisional).
 */
const HALVINGS: number = 8;

/**
 * The directions a clearing tries, in order, as shares of abduction and of
 * elbow flexion: out, folded, out and folded, then unfolded, out and unfolded,
 * in, in and folded, in and unfolded; and after those eight the eight that lie
 * midway between two of them, in the same order of their angles from out
 * through folded.
 */
const ORDER: readonly (readonly [number, number])[] = [
  [1, 0],
  [0, 1],
  [Math.SQRT1_2, Math.SQRT1_2],
  [0, -1],
  [Math.SQRT1_2, -Math.SQRT1_2],
  [-1, 0],
  [-Math.SQRT1_2, Math.SQRT1_2],
  [-Math.SQRT1_2, -Math.SQRT1_2],
  ...[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map(
    (degrees: number): readonly [number, number] => [
      Math.cos((degrees * Math.PI) / 180),
      Math.sin((degrees * Math.PI) / 180),
    ],
  ),
];

/**
 * An arm turned until its room is within its allowance.
 * Parameter props: The room an arm lacks over its allowance (degrees; cleared
 * at or below `TOLERANCE`) and how far outside their ranges its joints are
 * (degrees).
 * Returns: The reader of the arm's joint angles, the hand's unchanged, from the
 * arm; the arm with the least lacking room met when no direction clears it.
 */
export function prepareSolveHumanArmClearing({
  over,
  range,
}: ISolveHumanArmClearingInput): (
  arm: IAutoMovieMotionHumanArmClearance.IArm,
) => IAutoMovieMotionHumanArmClearance.IArm {
  return (
    arm: IAutoMovieMotionHumanArmClearance.IArm,
  ): IAutoMovieMotionHumanArmClearance.IArm => {
    if (over(arm) <= TOLERANCE) return arm;
    function turned(
      direction: readonly [number, number],
      degrees: number,
    ): IAutoMovieMotionHumanArmClearance.IArm {
      return {
        upper: [
          arm.upper[0],
          arm.upper[1] + direction[0] * degrees,
          arm.upper[2],
        ],
        lower: [
          arm.lower[0] + direction[1] * degrees,
          arm.lower[1],
          arm.lower[2],
        ],
        hand: arm.hand,
      };
    }
    const limit: number = range(arm) + 1e-9;
    let best: IAutoMovieMotionHumanArmClearance.IArm = arm;
    let least: number = over(arm);
    for (const { direction, reach } of RAYS) {
      let near: number = 0;
      while (near < reach - 1e-9) {
        const far: number = Math.min(near + STEP, reach);
        const candidate: IAutoMovieMotionHumanArmClearance.IArm = turned(
          direction,
          far,
        );
        if (range(candidate) > limit) break;
        const value: number = over(candidate);
        if (value <= TOLERANCE) {
          // The least turn of this direction that still clears the arm.
          let lo: number = near;
          let hi: number = far;
          for (let i: number = 0; i < HALVINGS; i++) {
            const mid: number = (lo + hi) / 2;
            if (over(turned(direction, mid)) <= TOLERANCE) hi = mid;
            else lo = mid;
          }
          return turned(direction, hi);
        }
        if (value < least) {
          least = value;
          best = candidate;
        }
        near = far;
      }
    }
    return best;
  };
}

/**
 * Each direction and how far a clearing turns along it. `SPAN` bounds each
 * freedom, so a ray between the two runs until its larger share reaches it: a
 * diagonal ray stopped at a length of `SPAN` turned each freedom only 28
 * degrees, and an arm a turn of 40 out and 40 unfolded clears was left 3
 * degrees short of its room.
 */
const RAYS: readonly {
  direction: readonly [number, number];
  reach: number;
}[] = ORDER.map((direction) => ({
  direction,
  reach: SPAN / Math.max(Math.abs(direction[0]), Math.abs(direction[1])),
}));

/**
 * The room an arm lacks over its allowance and how far outside their ranges its
 * joints are.
 */
interface ISolveHumanArmClearingInput {
  over: (arm: IAutoMovieMotionHumanArmClearance.IArm) => number;
  range: (arm: IAutoMovieMotionHumanArmClearance.IArm) => number;
}
