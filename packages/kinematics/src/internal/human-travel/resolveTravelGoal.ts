import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeLevel } from "../human-gait/placeLevel";
import { motionFailure } from "../motion/motionFailure";
import type { ITravelRequest } from "./ITravelRequest";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

// The four sides of a person in that person's own frame.
const SIDES: Readonly<Record<NonNullable<Base.IGap["from"]>, IAutoMovieVector3>> = {
  front: AHEAD, behind: { x: 0, y: 0, z: -1 }, left: { x: 1, y: 0, z: 0 }, right: { x: -1, y: 0, z: 0 },
};

/** Where the root stands at the end of a route. */
interface ITravelGoal {
  position: IAutoMovieVector3;

  /** The heading on arrival; the last leg's when absent. */
  heading?: number;

  /** The root from the target in the target's heading, for a target that moves. */
  offset: IAutoMovieVector3;
}

/**
 * Resolve where a route ends and which way the body faces there.
 *
 * A gap is measured from the front of the chest, on the declared side of the
 * target or on the line back to the start, and the body faces the target.
 */
export function resolveTravelGoal(
  { part: { props: route }, stance: { entry }, lengths, resolved }: ITravelRequest,
): IAutoMovieResult<ITravelGoal, Registry.IRelative<string>, null> {
  const { target, arrivalFacing, gap } = route;
  function missing(field: string, reason: string): IAutoMovieResult.IFailure<null, Registry.IRelative<string>> {
    return motionFailure("motion.travel", "reference", field, "a placed target and its measures", reason, ["props", field]);
  }
  function locate(): ITravelRequest.IPlace | undefined {
    if ("type" in target) {
      if (target.type === "world") return target.transform;
      if (target.type === "root" && target.entity === undefined)
        return placeLevel(entry.root.position, entry.root.heading, ORIGIN);
    } else if (target.kind === "point") {
      if (target.frame === "world") return { position: target.at };
      const scale: number | undefined = target.frame === "stature" ? lengths?.stature : 1;
      return scale === undefined ? undefined
        : { position: placeLevel(entry.root.position, entry.root.heading, V.scale(target.at, scale)).position };
    }
    return resolved?.target;
  }
  const place: ITravelRequest.IPlace | undefined = locate();
  if (!place) return missing("target", "The target has no place when the route opens.");
  const facing: IAutoMovieVector3 | undefined = place.rotation && Q.rotateVector(place.rotation, AHEAD);
  const turned: number | undefined = facing && Math.hypot(facing.x, facing.z) > 0 ? V.heading(facing) : undefined;

  let heading: number | undefined = arrivalFacing === "entry" ? entry.root.heading
    : typeof arrivalFacing === "object" ? arrivalFacing.yaw
    : arrivalFacing === "path" || gap || !("type" in target) ? undefined : turned;
  let offset: IAutoMovieVector3 = ORIGIN;
  if (gap) {
    const metres: number | undefined = typeof gap.distance === "number" ? gap.distance : reachOf(gap.distance);
    if (metres === undefined) return missing("gap", "An arm's reach needs the lengths of both arm segments and a drop within it.");
    const back: IAutoMovieVector3 = V.horizontal(V.subtract(entry.root.position, place.position));
    const out: IAutoMovieVector3 | undefined = gap.from === undefined
      ? V.length(back) > 0 ? V.normalize(back) : V.scale(V.fromHeading(entry.root.heading), -1)
      : turned === undefined ? undefined : placeLevel(ORIGIN, turned, SIDES[gap.from]).position;
    if (!out) return missing("gap", "A side needs a target with a heading.");
    offset = V.scale(out, metres + (lengths?.sternum ?? 0));
    if (arrivalFacing === undefined) heading = V.heading(V.scale(out, -1));
  }
  function reachOf({ elbow, dropShare }: Base.IArmReach): number | undefined {
    const upper: number | undefined = lengths?.upperArm, fore: number | undefined = lengths?.forearm;
    if (upper === undefined || fore === undefined) return undefined;
    // Both segments along and across the elbow's bisector.
    const half: number = elbow / 2 * Q.DEG2RAD;
    const reach: number = Math.hypot((upper + fore) * Math.cos(half), (upper - fore) * Math.sin(half));
    const drop: number = dropShare * (upper + fore);
    return drop > reach ? undefined : 2 * Math.sqrt((reach - drop) * (reach + drop));
  }
  // Only a frame lies on the floor. A person's region or a wall's point is above it.
  const floor: number = gap || "kind" in target ? entry.root.position.y : place.position.y;
  return { success: true, value: {
    position: { ...V.add(place.position, offset), y: floor }, ...(heading !== undefined && { heading }),
    offset: placeLevel(ORIGIN, -(turned ?? 0), offset).position,
  } };
}
