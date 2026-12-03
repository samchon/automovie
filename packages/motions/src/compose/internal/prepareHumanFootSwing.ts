import { AutoMovieEngineQuaternion, AutoMovieEngineVector3, AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFootLowest } from "../../posture/internal/prepareHumanFootLowest";

/*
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
 * Returns: The placement at how far through the swing in time, 0 to 1.
 */
export function prepareHumanFootSwing(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
  clearance: number,
  bearing: number = 0,
): (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const place: (s: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.ankle, to.ankle);
  const turn: (s: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
  const lowest: (foot: IAutoMovieMotionHumanFoot.IPlacement) => number =
    prepareHumanFootLowest(body, side);
  const low: number = lowest(from);
  const fall: number = lowest(to) - low;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const clearAt: number = bearing < clearance
    ? Math.asin(bearing / clearance) / Math.PI
    : 0;
  const travel: number = 1 - 2 * clearAt;
  return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => {
    const u: number = Math.min(1, Math.max(0, ratio));
    const s: number = share(Math.min(1, Math.max(0, (u - clearAt) / travel)));
    const ankle: IAutoMovieVector3 = place(s);
    const rotation: IAutoMovieQuaternion = turn(s);
    // How far the turn carries the sole's lowest point below its line between
    // the ends.
    const line: number = low + fall * s;
    const drop: number = Math.max(0, line - lowest({ ankle, rotation }));
    return {
      ankle: {
        ...ankle,
        y: ankle.y + clearance * Math.sin(Math.PI * u) + drop,
      },
      rotation,
    };
  };
}
