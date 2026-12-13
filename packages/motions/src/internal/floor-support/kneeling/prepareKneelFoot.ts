import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

import { prepareHumanFootPivot } from "../../foot-support/prepareHumanFootPivot";
import {
  prepareHumanFootPivotPlacement,
} from "../../foot-support/prepareHumanFootPivotPlacement";
import { prepareHumanLegArc } from "../../limb-chain-placement/prepareHumanLegArc";
import type { IKneelFootKey } from "./IKneelFootKey";
import { isKneelFootStill } from "./isKneelFootStill";
import { kneelFootArrival } from "./kneelFootArrival";
import { kneelFootDeparture } from "./kneelFootDeparture";
import type {
  IPrepareKneelFootResult2,
} from "./prepare-kneel-foot/IPrepareKneelFootResult2";
import { prepareKneelTravel } from "./prepareKneelTravel";

/**
 * Prepare one foot's trajectory between fixed kneeling keys. A stationary toe joint
 * remains the pivot while pitch changes; a moving one follows the foot's
 * straight way between its two prepared rigid placements, raised by a lift
 * timed on the phase's linear share: the way and the turn run on the
 * minimum-jerk progress. The lift joins three stops at departure, peak
 * clearance and arrival with two minimum-jerk halves (Flash and Hogan
 * 1985). A following action then inherits no vertical velocity at rest.
 * Parameter body: The fixed body of this plan.
 * Parameter side: The foot.
 * Parameter from: Its entry key, immutable during the trajectory.
 * Parameter to: Its exit key, immutable during the trajectory.
 * Parameter clearance: The moving foot's vertical clearance in metres.
 * Parameter travel: The plan's airborne travel and turn profile.
 * Returns: The placement, bearing state and toe flexion in degrees at a
 * progress share and the phase's linear share.
 */
export function prepareKneelFoot(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  from: IKneelFootKey,
  to: IKneelFootKey,
  clearance: number,
  travel: (time: number) => number = prepareKneelTravel(clearance),
): (ratio: number, linear: number) => IPrepareKneelFootResult2 {
  const moves: boolean = !isKneelFootStill(from, to);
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
          y: placed.ankle.y + clearance * share(2 * Math.min(l, 1 - l)),
        },
      };
    };
  })();
  // A foot that lands heel up strikes its toes `STRIKE` into the phase and
  // bears on its toe pads from then on, while the knee comes down and the
  // ankle rolls over them; one that leaves heel up bears on its toe pads
  // until the knee has risen as long, then lifts.
  const strike: number = kneelFootArrival(from, to);
  const lift: number = kneelFootDeparture(from, to);
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const timed: boolean = strike < 1 || lift > 0;
  return (ratio: number, linear: number): IPrepareKneelFootResult2 => {
    const l: number = timed
      ? Math.min(1, Math.max(0, (linear - lift) / (strike - lift)))
      : linear;
    const s: number = moves ? travel(l) : ratio;
    return {
      placement: place(s, l),
      planted: !moves || l <= 0 || l >= 1,
      toes: from.toes + (to.toes - from.toes) * s,
    };
  };
}
