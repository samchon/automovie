import {
  AutoMovieGeometrySpace as Space,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanWalkableFloor as WalkableFloor,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBlockedRoute } from "./IBlockedRoute";
import type { ITravelRequest } from "./ITravelRequest";
import { planWalkableRoute } from "./planWalkableRoute";

/** Sides of the polygon drawn round a circle. It is at most 2 percent wider. */
const SIDES: number = 16;

/** The places that a route goes through after its start, and why it ends early. */
interface IClearWay {
  places: readonly IAutoMovieVector3[];
  refusal?: IBlockedRoute;

  /** Metres that the body may stray from a place on the way. Any distance when absent. */
  room?: (place: IAutoMovieVector3) => number;
}

/**
 * Lead a route round people and solids and over its walkable floor.
 *
 * A circle that the body already stands closer to than its clearance keeps the
 * distance that it has there, since the route can only leave it.
 *
 * @param from The middle between both feet where the route starts.
 * @param places The places to go through, the last one the goal.
 * @returns `undefined` where a clearance is needed and neither declared nor
 *   measured.
 */
export function findClearWay(
  from: IAutoMovieVector3, places: readonly IAutoMovieVector3[],
  { part: { props: { avoid, within } }, lengths, resolved }: Pick<ITravelRequest, "part" | "lengths" | "resolved">,
): IClearWay | undefined {
  if (!avoid && !within) return { places };
  const { shoulderHalfWidth, upperArmRadius }: NonNullable<ITravelRequest["lengths"]> = lengths ?? {};
  const breadth: number | undefined = shoulderHalfWidth === undefined || upperArmRadius === undefined
    ? undefined : shoulderHalfWidth + upperArmRadius;
  const personal: number | undefined = avoid?.clearance ?? breadth;
  const clearance: number | undefined = within ? within.clearance ?? breadth : personal;
  if (clearance === undefined || (avoid && personal === undefined)) return undefined;

  const solids: IAutoMovieVector3[][] = [];
  for (const { at, radius } of avoid ? [...avoid.obstacles ?? [], ...resolved?.avoid ?? []] : []) {
    const wide: number = (radius + Math.max(0, personal! - clearance)) / Math.cos(Math.PI / SIDES);
    const corner: number = Math.min(wide, V.horizontalDistance(from, at) - clearance);
    if (corner > 0) solids.push(Array.from({ length: SIDES }, (_: unknown, k: number): IAutoMovieVector3 =>
      V.addScaled({ ...at, y: from.y }, V.fromHeading(360 * k / SIDES), corner)));
  }
  if (!within && !solids.length) return { places };

  const floor: WalkableFloor = {
    ...within ?? { ground: from.y, area: { outer: Space.footprintRing(frame([from, ...places, ...solids.flat()], 4 * clearance)), holes: [] } },
    clearance, obstacles: [...within?.obstacles ?? [], ...solids.map((footprint: IAutoMovieVector3[]) => ({ footprint }))],
  };
  const planned: ReturnType<typeof planWalkableRoute> = planWalkableRoute(from, places, floor, lengths);
  const { room } = planned;
  if (planned.feasible) return { places: planned.waypoints, room };
  const { prefix, requested, stop, witness, reason } = planned;
  return { places: prefix, room, refusal: { requested, stop, witness, reason } };
}

/** A level rectangle round points, wide enough to walk round each of them. */
function frame(points: readonly IAutoMovieVector3[], margin: number): IAutoMovieVector3[] {
  const xs: number[] = points.map((point: IAutoMovieVector3): number => point.x);
  const zs: number[] = points.map((point: IAutoMovieVector3): number => point.z);
  const y: number = points[0]!.y;
  const [left, right]: readonly [number, number] = [Math.min(...xs) - margin, Math.max(...xs) + margin];
  const [back, front]: readonly [number, number] = [Math.min(...zs) - margin, Math.max(...zs) + margin];
  return [{ x: left, y, z: back }, { x: right, y, z: back }, { x: right, y, z: front }, { x: left, y, z: front }];
}
