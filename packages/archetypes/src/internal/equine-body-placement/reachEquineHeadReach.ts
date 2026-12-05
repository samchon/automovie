import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";
import { toBodyEquineHeadReach } from "./toBodyEquineHeadReach";
import { axisEquineHeadReach } from "./axisEquineHeadReach";
import { toModelEquineHeadReach } from "./toModelEquineHeadReach";
import { EQUINE_HEAD_REACH_DEGREES } from "./EQUINE_HEAD_REACH_DEGREES";

/**
 * Bring the muzzle's surface to a target, short of it by a clearance.
 * Parameter bars: The current bars.
 * Parameter target: The target, model space.
 * Parameter gap: The held clearance, metres, nonnegative.
 * Parameter archetype: The animal's producer name, for a refusal.
 * Parameter under: Whether the poll bends down under the line from the root to
 * the target, as a foal reaches up to an udder; it bends up otherwise.
 * Returns: The neck's and head's turns.
 * When the target lies outside the two
 * links' band from the neck's root.
 */
export function reachEquineHeadReach(
  bars: IEquineHeadReachBars,
  target: IAutoMovieVector3,
  gap: number,
  archetype: string,
  under: boolean = false,
): IEquineHeadReachTurn {
  const local: IAutoMovieVector3 = toBodyEquineHeadReach(
    bars,
    AutoMovieEngineVector3.subtract(target, bars.root),
  );
  const a: number = AutoMovieEngineVector3.distance(bars.poll, bars.root);
  const b: number = bars.muzzle + gap;
  const horizontal: number = Math.hypot(local.x, local.z);
  const distance: number = Math.hypot(horizontal, local.y);
  const minimum: number = Math.abs(a - b);
  const maximum: number = a + b;
  if (distance < minimum || distance > maximum)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: "target",
      value: distance,
      feasible: { kind: "range", minimum, maximum, unit: "m" },
      reason: `the target lies ${distance} m from the neck's root, outside the neck and head's reach`,
      fix: "Place the target within the neck and head's reach of the standing horse, or move the horse.",
    });
  const bearing: number = Math.atan2(local.x, local.z);
  const elevation: number =
    Math.atan2(local.y, horizontal) +
    (under ? -1 : 1) *
      Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            (a * a + distance * distance - b * b) / (2 * a * distance),
          ),
        ),
      );
  const forward: IAutoMovieVector3 = {
    x: Math.sin(bearing),
    y: 0,
    z: Math.cos(bearing),
  };
  const poll: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(forward, a * Math.cos(elevation)),
    { x: 0, y: a * Math.sin(elevation), z: 0 },
  );
  const towards: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    local,
    poll,
  );
  return {
    neck: turn(bars, bars.neck, bearing, elevation),
    head: turn(
      bars,
      bars.head,
      Math.atan2(towards.x, towards.z),
      Math.atan2(towards.y, Math.hypot(towards.x, towards.z)),
    ),
  };
}

/**
 * The delta taking a bar from its bearing and elevation to new ones: unturn
 * its bearing, pitch in the forward plane, turn to the new bearing.
 */
function turn(
  bars: IEquineHeadReachBars,
  rotation: IAutoMovieQuaternion,
  bearing: number,
  elevation: number,
): IAutoMovieQuaternion {
  const current: IAutoMovieVector3 = toBodyEquineHeadReach(bars, axisEquineHeadReach(rotation));
  const from: number = Math.atan2(current.x, current.z);
  const rise: number = Math.atan2(
    current.y,
    Math.hypot(current.x, current.z),
  );

  // A turn of +theta about +X lowers a forward-pointing bar's elevation by theta.
  return toModelEquineHeadReach(
    bars,
    AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        bearing * EQUINE_HEAD_REACH_DEGREES,
      ),
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
          (rise - elevation) * EQUINE_HEAD_REACH_DEGREES,
        ),
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
          -from * EQUINE_HEAD_REACH_DEGREES,
        ),
      ),
    ),
  );
}
