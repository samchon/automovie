import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMotionDemand } from "../motion-compiler/demand/IMotionDemand";
import type { IFootworkSwingSample } from "./IFootworkSwingSample";
import { prepareHumanFootLowest } from "./prepareHumanFootLowest";
import { prepareHumanFootSwingTiming } from "./prepareHumanFootSwingTiming";

/**
 * A stepping foot's placement through its swing: it travels and turns on a
 * minimum-jerk share of the swing's time (Flash and Hogan 1985), and its sole's
 * lowest point rises by `clearance sin(pi u)` of that time `u` above the line
 * joining that point's heights at the two ends. Clearance is the sole's, as
 * gait measures it at the foot's lowest point, the toe's minimum clearance of
 * the swing (Winter 1992, Phys Ther 72(1):45-53), not the ankle's: a foot that
 * turns as it swings (onto a raised heel, the ball landing first) carries its
 * toe below the ankle's path, so an ankle raised by the half sine let the toe
 * reach the floor while it still travelled. The ankle therefore rises by the
 * half sine and by how far the foot's turn at that share carries its sole's
 * lowest point (`humanFootLowest`) below that line. Near either end the rise
 * changes at first order in time while the travel and the turn change at third
 * order, so the foot leaves its support before it moves along it and comes down
 * after it has stopped: no point of the sole slides on the support at lift-off
 * or at touch-down. A curve whose rise follows the travel's own share (a
 * parabola of it) keeps the sole within a few millimetres of the support while
 * the foot already slides, and the toes on the floor drag.
 * Parameter body: The body.
 * Parameter side: The swinging foot.
 * Parameter from: The placement the foot leaves.
 * Parameter to: The placement it lands on.
 * Parameter clearance: The sole's greatest rise above its line, metres.
 * Parameter bearing: When given, the rise at which horizontal travel and
 * turn can begin and below which they finish, metres above the sole line.
 * Parameter demand: Supplied only for a fit on materialized endpoints.
 * Parameter refine: A forefoot roll uses the same travel fraction after
 * the sole clears its support.
 * Returns: The placement at how far through the swing in time, 0 to 1.
 */
export function prepareHumanFootSwing(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
  clearance: number,
  bearing: number = 0,
  demand?: IMotionDemand,
  refine?: (
    foot: IAutoMovieMotionHumanFoot.IPlacement,
    travel: number,
  ) => IAutoMovieMotionHumanFoot.IPlacement,
): (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const place: (s: number) => IAutoMovieVector3 =
    AutoMovieCoreVector3.prepareLerp(from.ankle, to.ankle);
  const turn: (s: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareSlerp(from.rotation, to.rotation);
  const lowest: (foot: IAutoMovieMotionHumanFoot.IPlacement) => number =
    prepareHumanFootLowest(
      body,
      side,
      demand === undefined ? "live" : "materialized",
    );
  const low: number = lowest(from);
  const fall: number = lowest(to) - low;
  const timing: ReturnType<typeof prepareHumanFootSwingTiming> =
    prepareHumanFootSwingTiming(clearance, bearing);
  function interpolate(ratio: number): IFootworkSwingSample {
    const { travel, lift }: ReturnType<typeof timing> = timing(ratio);
    return { travel, lift, ankle: place(travel), rotation: turn(travel) };
  }
  if (demand === undefined && refine === undefined)
    return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => {
    const { travel, lift }: ReturnType<typeof timing> = timing(ratio);
    return placeSole(place(travel), turn(travel), travel, lift);
  };
  const at: typeof interpolate = demand?.sample({ type: "owned", read: interpolate }).read ??
    interpolate;
  return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => {
    const { travel, lift, ankle, rotation }: IFootworkSwingSample = at(ratio);
    const foot: IAutoMovieMotionHumanFoot.IPlacement = placeSole(
      ankle,
      { ...rotation },
      travel,
      lift,
    );
    return refine === undefined ? foot : refine(foot, travel);
  };

  function placeSole(
    ankle: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    s: number,
    lift: number,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    // How far the turn carries the sole's lowest point below its line between
    // the ends.
    const line: number = low + fall * s;
    const drop: number = Math.max(0, line - lowest({ ankle, rotation }));
    return {
      ankle: {
        ...ankle,
        y: ankle.y + lift + drop,
      },
      rotation,
    };
  }
}
