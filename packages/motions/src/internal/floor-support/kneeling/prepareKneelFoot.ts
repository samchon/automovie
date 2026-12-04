import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { prepareHumanFootPivot } from "../../../posture/internal/prepareHumanFootPivot";
import { prepareHumanFootPivotPlacement } from "../../../posture/internal/prepareHumanFootPivotPlacement";
import { prepareHumanLegArc } from "../../../compose/internal/prepareHumanLegArc";
import { kneelKeys } from "./kneelKeys";

/*
 * Prepare one foot's trajectory between fixed kneeling keys. A stationary toe joint
 * remains the pivot while pitch changes; a moving one follows the foot's
 * straight way between its two prepared rigid placements, raised by a lift
 * timed on the phase's linear share: the way and the turn run on the
 * minimum-jerk progress, whose speed vanishes at both ends as the square of the
 * time left, while the lift 4 c l (1 - l) vanishes only linearly in it, so the
 * sole leaves and meets the floor moving straight up and down, at no horizontal
 * speed, as a foot set down onto its toes does instead of skating onto them.
 * Parameter body: The fixed body of this plan.
 * Parameter side: The foot.
 * Parameter from: Its entry key, immutable during the trajectory.
 * Parameter to: Its exit key, immutable during the trajectory.
 * Parameter clearance: The moving foot's vertical clearance in metres.
 * Returns: The placement, bearing state and toe flexion in degrees at a
 * progress share and the phase's linear share.
 */
export function prepareKneelFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  from: kneelKeys.IFoot,
  to: kneelKeys.IFoot,
  clearance: number,
): (ratio: number, linear: number) => IPrepareKneelFootResult2 {
  const moves: boolean = !kneelKeys.still(from, to);
  const place: (
    ratio: number,
    linear: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement = ((): ((
    ratio: number,
    linear: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement) => {
    if (!moves) {
      const pivot: ReturnType<ReturnType<typeof prepareHumanFootPivot>> =
        prepareHumanFootPivot(body, side, "mtp")(from.at, from.heading);
      return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement =>
        pivot(from.pitch + (to.pitch - from.pitch) * ratio);
    }
    const pivotAt: ReturnType<typeof prepareHumanFootPivotPlacement> =
      prepareHumanFootPivotPlacement(body, side, {
        type: "socket",
        socket: "mtp",
      });
    const start: IAutoMovieMotionHumanFoot.IPlacement = pivotAt(
      from.at,
      from.heading,
      from.pitch,
    );
    const end: IAutoMovieMotionHumanFoot.IPlacement = pivotAt(
      to.at,
      to.heading,
      to.pitch,
    );
    const arc: ReturnType<typeof prepareHumanLegArc> = prepareHumanLegArc(
      start,
      end,
      0,
    );
    return (
      ratio: number,
      linear: number,
    ): IAutoMovieMotionHumanFoot.IPlacement => {
      const placed: IAutoMovieMotionHumanFoot.IPlacement = arc(ratio);
      const l: number = Math.min(1, Math.max(0, linear));
      return {
        ...placed,
        ankle: {
          ...placed.ankle,
          y: placed.ankle.y + 4 * clearance * l * (1 - l),
        },
      };
    };
  })();
  // A foot that lands heel up strikes its toes `STRIKE` into the phase and
  // bears on its toe pads from then on, while the knee comes down and the
  // ankle rolls over them; one that leaves heel up bears on its toe pads
  // until the knee has risen as long, then lifts.
  const strike: number = prepareKneelFoot.arrival(from, to);
  const lift: number = prepareKneelFoot.departure(from, to);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (ratio: number, linear: number): IPrepareKneelFootResult2 => {
    const timed: boolean = strike < 1 || lift > 0;
    const l: number = timed
      ? Math.min(1, Math.max(0, (linear - lift) / (strike - lift)))
      : linear;
    const s: number = timed ? share(l) : ratio;
    return {
      placement: place(s, l),
      planted: !moves || s <= 0 || s >= 1,
      toes: from.toes + (to.toes - from.toes) * s,
    };
  };
}

/*
 * Companion constants and readers of prepareKneelFoot: the share by
 * which a foot landing heel up has struck its toes, and when a foot's trajectory
 * ends and starts within its phase.
 */
export namespace prepareKneelFoot {
  /*
   * The share of a phase's linear time by which a foot landing heel up has
   * struck its toes, the rest left for the knee to come down over them
   * (provisional).
   */
  export const STRIKE: number = 0.8;

  /*
   * When a foot's trajectory ends, as a share of its phase: `STRIKE` for a foot
   * that moves and lands heel up on its toes, the phase's end otherwise.
   * Parameter from: The foot's entry key.
   * Parameter to: The foot's exit key.
   * Returns: The share.
   */
  export function arrival(from: kneelKeys.IFoot, to: kneelKeys.IFoot): number {
    return !kneelKeys.still(from, to) && to.pitch < 0 ? STRIKE : 1;
  }

  /*
   * When a foot's trajectory starts, as a share of its phase: `1 - STRIKE` for a
   * foot that moves off a heel-up stance on its toes, the phase's start
   * otherwise.
   * Parameter from: The foot's entry key.
   * Parameter to: The foot's exit key.
   * Returns: The share.
   */
  export function departure(
    from: kneelKeys.IFoot,
    to: kneelKeys.IFoot,
  ): number {
    return !kneelKeys.still(from, to) && from.pitch < 0 ? 1 - STRIKE : 0;
  }
}

/*
 * The record of `IPrepareKneelFootResult2`'s site.
 */
type IPrepareKneelFootResult2 = {
  placement: IAutoMovieMotionHumanFoot.IPlacement;
  planted: boolean;
  toes: number;
};
