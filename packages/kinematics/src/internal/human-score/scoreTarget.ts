import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import { goalFrame } from "../human-goals/goalFrame";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";
import type { IScoreClock } from "./IScoreClock";

/**
 * Where a finger plays on an instrument in the world: the frame of the key or the
 * string, a stopped string at the fret that crosses it.
 */
export function scoreTarget(
  context: IGoalContext,
  prop: string,
  { site, fretSite }: Pick<IScoreClock.IContact, "site" | "fretSite">,
  instant: Reader.IInstant,
  owner: Reader.ISubject,
): ReturnType<typeof goalFrame> {
  const played = goalFrame(context, { type: "site", entity: prop, site }, instant, owner);
  if (!played.success || fretSite === undefined) return played;
  const fret = goalFrame(context, { type: "site", entity: prop, site: fretSite }, instant, owner);
  if (!fret.success) return fret;
  const { position, rotation } = played.value;
  const string = Q.rotateVector(rotation, { x: 1, y: 0, z: 0 });
  const normal = Q.rotateVector(fret.value.rotation, { x: 0, y: 0, z: 1 });
  const crossing: number = V.dot(string, normal);
  if (crossing === 0) return motionFailure("motion.hand", "affordance", site, "a crossing fret",
    "The string misses the fret.", [prop, site]);
  return { success: true, value: { rotation,
    position: V.addScaled(position, string, V.dot(V.subtract(fret.value.position, position), normal) / crossing) } };
}
