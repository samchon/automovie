import type {
  IAutoMovieEnvironmentPlanPoint,
  IAutoMoviePlanarRegion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { combinePlanarRegions } from "../planar-region/combinePlanarRegions";
import { partPlanarRegion } from "../planar-region/partPlanarRegion";
import { planarRegionFailure } from "../planar-region/planarRegionFailure";

/**
 * Take from a plan all that lies nearer to its border than a distance.
 *
 * What is left may fall into several parts, as at a neck narrower than twice the distance, and a hole may
 * open into the border. A corner that points into the plan is taken away with straight sides around
 * it, so nothing nearer than the distance is left and a little more than that is gone.
 *
 * Each border is moved first. Only where the moved borders turn round, cross or meet are the strips along
 * every edge subtracted, which is exact and slower.
 *
 * A plan whose rings cross is taken in its parts. Who reads its statement tells that.
 *
 * @reference [Clipper2](https://github.com/AngusJohnson/Clipper2): an offset is a union, and mitred corners
 */
export function erodePlan(
  boundary: readonly IAutoMovieEnvironmentPlanPoint[], holes: readonly (readonly IAutoMovieEnvironmentPlanPoint[])[], distance: number,
): ReturnType<typeof lifted>[] {
  const plan = partPlanarRegion(
    { outer: flat(boundary), holes: holes.map(flat) },
    "plan",
  );
  if (!plan.success && !plan.value.length)
    throw new RangeError(plan.errors[0]!.reason);
  return plan.value.flatMap((part) => erodePart(part, distance));
}

/** Take from a region without a fault what lies nearer to its border than a distance. */
function erodePart(
  plan: IAutoMoviePlanarRegion,
  distance: number,
): ReturnType<typeof lifted>[] {
  if (distance <= 0) return [lifted(plan)];
  const rings: IEdge[][] = [plan.outer, ...(plan.holes ?? [])].map((ring, i) =>
    edgesOf(ring, i === 0 ? 1 : -1),
  );
  const moved: (IAutoMovieVector2[] | null)[] = rings.map(move);
  if (moved.every((ring): ring is IAutoMovieVector2[] => ring !== null)) {
    const region: IAutoMoviePlanarRegion = {
      outer: moved[0]!,
      holes: moved.slice(1),
    };
    if (planarRegionFailure(region, "eroded") === null) return [lifted(region)];
  }
  // A strip without an area is thinner than its coordinates round.
  const taken: IAutoMoviePlanarRegion[] = rings.flatMap(strips).filter(
    (strip) => planarRegionFailure(strip, "strip") === null,
  );
  const rest = combinePlanarRegions([plan], taken, "difference");
  if (!rest.success)
    throw new RangeError(rest.errors.map(({ reason }) => reason).join(", "));
  return rest.value.map(lifted);

  /** The border moved as a whole, or null where a side of it turns round or a corner is too sharp. */
  function move(edges: readonly IEdge[]): IAutoMovieVector2[] | null {
    const corners: (IAutoMovieVector2 | null)[] = edges.map((edge, i) =>
      mitre(edge.from, edges.at(i - 1)!.inward, edge.inward),
    );
    const whole: boolean = edges.every(({ way }, i) => {
      const a = corners[i]!;
      const b = corners[(i + 1) % corners.length]!;
      return a && b && (b.x - a.x) * way.x + (b.y - a.y) * way.y > 0;
    });
    return whole ? corners as IAutoMovieVector2[] : null;
  }

  /** Everything within the distance of a border on the side of the plan. */
  function strips(edges: readonly IEdge[]): IAutoMoviePlanarRegion[] {
    return edges.flatMap((edge, i) => {
      const { from, inward } = edge;
      const before: IEdge = edges.at(i - 1)!;
      const { from: to } = edges[(i + 1) % edges.length]!;
      const side: IAutoMoviePlanarRegion = { outer: [from, to, beside(to, inward), beside(from, inward)], holes: [] };
      // Only a corner that points into the plan leaves a gap between the strips of its two sides.
      const turn: number = before.inward.x * inward.y - before.inward.y * inward.x;
      const facing: number = before.inward.x * inward.x + before.inward.y * inward.y;
      if (turn * edge.sign > 0 || (turn === 0 && facing > 0)) return [side];
      const kite = (
        a: IAutoMovieVector2,
        b: IAutoMovieVector2,
      ): IAutoMoviePlanarRegion =>
        ({ outer: [from, beside(from, a), mitre(from, a, b)!, beside(from, b)], holes: [] });
      if (facing >= 0) return [side, kite(before.inward, inward)];
      // Halving a sharp turn keeps the corners of both halves near.
      const sum: IAutoMovieVector2 = { x: before.inward.x + inward.x, y: before.inward.y + inward.y };
      const length: number = hypotBinary64(sum.x, sum.y);
      const middle: IAutoMovieVector2 = length > weldDistance(1) ? { x: sum.x / length, y: sum.y / length } : before.way;
      return [side, kite(before.inward, middle), kite(middle, inward)];
    });
  }

  function beside(
    point: IAutoMovieVector2,
    by: IAutoMovieVector2,
  ): IAutoMovieVector2 {
    return { x: point.x + distance * by.x, y: point.y + distance * by.y };
  }

  /** Where two sides meet after they moved, null for a turn of more than a quarter. */
  function mitre(
    point: IAutoMovieVector2,
    a: IAutoMovieVector2,
    b: IAutoMovieVector2,
  ): IAutoMovieVector2 | null {
    const share: number = 1 + a.x * b.x + a.y * b.y;
    // Two unit vectors at a right angle, such as the halves of a full reversal, round to a little less.
    return share < 1 - weldDistance(1)
      ? null
      : beside(point, { x: (a.x + b.x) / share, y: (a.y + b.y) / share });
  }
}

interface IEdge {
  readonly from: IAutoMovieVector2;
  /** Unit direction along the edge. */
  readonly way: IAutoMovieVector2;
  /** Unit direction square to it, into the plan. */
  readonly inward: IAutoMovieVector2;
  /** 1 where the plan lies to the left of the edge, -1 where it lies to the right. */
  readonly sign: number;
}

/** @param side 1 for the border around the plan, -1 for a hole in it. */
function edgesOf(ring: readonly IAutoMovieVector2[], side: number): IEdge[] {
  const sign: number = side * Math.sign(measureDoubledPlanarArea(ring));
  return ring.flatMap((from, i): IEdge[] => {
    const to: IAutoMovieVector2 = ring[(i + 1) % ring.length]!;
    const length: number = hypotBinary64(to.x - from.x, to.y - from.y);
    // A corner that is stated twice bounds nothing.
    if (length === 0) return [];
    const way: IAutoMovieVector2 = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
    return [{ from, way, inward: { x: -sign * way.y, y: sign * way.x }, sign }];
  });
}

function flat(
  ring: readonly IAutoMovieEnvironmentPlanPoint[],
): IAutoMovieVector2[] {
  return ring.map(({ x, z }) => ({ x, y: z }));
}

function lifted(
  { outer, holes }: IAutoMoviePlanarRegion,
): { boundary: IAutoMovieEnvironmentPlanPoint[]; holes: IAutoMovieEnvironmentPlanPoint[][] } {
  const lift = (
    ring: readonly IAutoMovieVector2[],
  ): IAutoMovieEnvironmentPlanPoint[] => ring.map(({ x, y }) => ({ x, z: y }));
  return { boundary: lift(outer), holes: (holes ?? []).map(lift) };
}
