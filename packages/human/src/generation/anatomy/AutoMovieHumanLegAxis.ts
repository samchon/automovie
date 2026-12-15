import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLegAxis,
} from "@automovie/interface";

import { HUMAN_LEG_AXIS_FRAME_STEP } from "../../internal/leg/leg-axis/HUMAN_LEG_AXIS_FRAME_STEP";
import { HUMAN_LEG_AXIS_PAD } from "../../internal/leg/leg-axis/HUMAN_LEG_AXIS_PAD";
import { humanLegAxisFrameAt } from "../../internal/leg/leg-axis/humanLegAxisFrameAt";
import { humanLegAxisFrameRate } from "../../internal/leg/leg-axis/humanLegAxisFrameRate";
import { humanLegAxisInterpolated } from "../../internal/leg/leg-axis/humanLegAxisInterpolated";
import { humanLegAxisOf } from "../../internal/leg/leg-axis/humanLegAxisOf";

/**
 * The leg's axis and its section planes, in the left leg's canonical frame.
 *
 * The leg is built straight in its own frame, and the bind posture is the
 * rotation that places it: the section normal turns from the ankle ring's
 * vertical to the shank, from the shank to the thigh across the knee, and from
 * the thigh back to the crotch ring's vertical, each a turn about one fixed
 * axis square to both directions, eased by the smootherstep so that it starts
 * and ends without angular velocity. A turn about a fixed axis carries the
 * in-plane axes without twist; the three turns together leave a residual twist
 * about the vertical, which runs out evenly along the leg so both end rings
 * keep their own axes. The knee turns over as many skin depths as a joint's
 * bend spreads over, and the end rings over the reaches their differences fade
 * over. The origin of a plane runs along the section normal through the knee.
 *
 * These are plane laws, not shape fades: the neighbours' rings are horizontal,
 * so the planes must be vertical where they meet them.
 */
export namespace AutoMovieHumanLegAxis {
  /**
   * The frames: vertical at the ankle ring, square to the shank, turned to the
   * thigh across the knee, and vertical again at the crotch ring.
   *
   * @param bones The side's joints, canonical.
   * @param s0 Station of the ankle ring.
   * @param s1 Station of the crotch ring.
   * @param knee Half of the knee's turn.
   * @param ankle Reach of the turn off the ankle ring.
   * @param crotch Reach of the turn onto the crotch ring.
   */
  export function of(
    bones: IAutoMovieHumanLegAxis.IJoints,
    s0: number,
    s1: number,
    knee: number,
    ankle: number,
    crotch: number,
  ): IAutoMovieHumanLegAxis.IFrames {
    return humanLegAxisOf(bones, s0, s1, knee, ankle, crotch);
  }

  /**
   * A table's value at s by cubic Hermite, with derivatives from `rate`.
   *
   * @param table Values at whole millimetres from `first`.
   * @param rate Derivative at a station.
   * @param first Station of the table's first value.
   * @param s Station read.
   */
  export function interpolated(
    table: readonly AutoMovieVector3Tuple[],
    rate: IAutoMovieHumanLegAxis.InterpolatedRate,
    first: number,
    s: number,
  ): AutoMovieVector3Tuple {
    return humanLegAxisInterpolated(table, rate, first, s);
  }

  /** The frame at station s, canonical. */
  export function frameAt(
    frames: IAutoMovieHumanLegAxis.IFrames,
    s: number,
  ): IAutoMovieHumanLegAxis.IFrame {
    return humanLegAxisFrameAt(frames, s);
  }

  /**
   * The frame's station derivative at s.
   *
   * @param frames The frames.
   * @param s Station.
   * @param side 0 for the central difference; 1 or -1 for the one-sided
   *   difference of second order toward that side, where nothing exists past a
   *   ring.
   */
  export function frameRate(
    frames: IAutoMovieHumanLegAxis.IFrames,
    s: number,
    side: 1 | -1 | 0,
  ): IAutoMovieHumanLegAxis.IFrame {
    return humanLegAxisFrameRate(frames, s, side);
  }

  /** Margin of the origin's table past the rings, mm. */
  export const PAD = HUMAN_LEG_AXIS_PAD;

  /** Station step of the frame differences, mm. */
  export const FRAME_STEP = HUMAN_LEG_AXIS_FRAME_STEP;
}
