import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { IBedEdge } from "./IBedEdge";
import type { IGroundBed } from "./IGroundBed";
import type { IGroundSlope } from "./IGroundSlope";

type Corner = IAutoMovieHeightRule.IBedCorner;

/** How far one bed's verge would move another bed, and where. */
export interface IBedConflict {
  /** Metres; none or less where both keep their heights. */
  readonly excess: number;

  /** The place on the other bed where it is greatest. */
  readonly at: Corner;
}

/**
 * Measure how far the verges of one bed lie past the height of another.
 *
 * A fill over the other bed, less that bed's plane, is concave over the plan, so
 * its greatest value has few possible places. Seen from a place of the first bed
 * the excess falls evenly along every ray, so it peaks where one of the two
 * places is a corner, or where they meet, or on the border of the margin:
 *
 * - at a corner of either bed and where two edges cross
 * - on an edge of the other bed at the foot that a corner's slope reaches
 * - where an edge enters the margin, and at the lowest place of the margin
 *
 * The excess is read from the verge itself at each, so a place that is no peak
 * does no harm. A cut is the same on the mirrored ground.
 */
export function measureBedConflict(
  bed: IGroundBed,
  other: IGroundBed,
): IBedConflict {
  let worst: IBedConflict = { excess: -Infinity, at: other.polygon[0]! };
  // Beds that the circles about them already keep apart need no search.
  const apart: number = Math.max(
    0,
    Math.hypot(bed.reach.x - other.reach.x, bed.reach.z - other.reach.z) -
      bed.reach.radius -
      other.reach.radius -
      bed.margin,
  );
  if (
    bed.reach.highest - bed.fill.rate * apart <= other.reach.lowest &&
    bed.reach.lowest + bed.cut.rate * apart >= other.reach.highest
  )
    return { ...worst, excess: 0 };
  const climb: IGroundSlope = other.plane(0, 0);
  const steep: number = Math.hypot(climb.x, climb.z);
  for (const side of [1, -1] as const) {
    const rate: number = side === 1 ? bed.fill.rate : bed.cut.rate;
    const places: Corner[] = [...other.polygon];
    for (const corner of bed.polygon) {
      // The margin's lowest place under a fill, its highest over a cut.
      places.push(
        steep === 0
          ? corner
          : {
              x: corner.x - (side * bed.margin * climb.x) / steep,
              z: corner.z - (side * bed.margin * climb.z) / steep,
            },
      );
      for (const edge of other.edges)
        places.push(
          ...feet(corner, edge, side * along(climb, edge), rate),
          ...rims(corner, edge, bed.margin),
        );
    }
    for (const border of bed.edges)
      for (const edge of other.edges)
        places.push(...crossings(border, edge, bed.margin));
    for (const at of places) {
      if (other.distance(at.x, at.z) > 0) continue;
      const plane: number = other.plane(at.x, at.z).value;
      const excess: number =
        side === 1
          ? bed.fill.at(at.x, at.z).value - plane
          : plane - bed.cut.at(at.x, at.z).value;
      if (excess > worst.excess) worst = { excess, at };
    }
  }
  return worst;
}

function along(climb: IGroundSlope, edge: IBedEdge): number {
  return climb.x * edge.tx + climb.z * edge.tz;
}

function placeOn(edge: IBedEdge, u: number): Corner[] {
  return u < 0 || u > edge.length
    ? []
    : [{ x: edge.from.x + u * edge.tx, z: edge.from.z + u * edge.tz }];
}

/** Where an edge that climbs by `lean` comes nearest to a corner's verge. */
function feet(
  corner: Corner,
  edge: IBedEdge,
  lean: number,
  rate: number,
): Corner[] {
  if (Math.abs(lean) >= rate) return [];
  const dx: number = corner.x - edge.from.x;
  const dz: number = corner.z - edge.from.z;
  const h: number = Math.abs(dx * edge.nx + dz * edge.nz);
  return placeOn(
    edge,
    dx * edge.tx +
      dz * edge.tz -
      (lean * h) / Math.sqrt(rate * rate - lean * lean),
  );
}

/** Where an edge crosses the circle of the margin about a corner. */
function rims(corner: Corner, edge: IBedEdge, margin: number): Corner[] {
  const dx: number = corner.x - edge.from.x;
  const dz: number = corner.z - edge.from.z;
  const h: number = dx * edge.nx + dz * edge.nz;
  if (Math.abs(h) >= margin) return [];
  const u: number = dx * edge.tx + dz * edge.tz;
  const half: number = Math.sqrt(margin * margin - h * h);
  return [...placeOn(edge, u - half), ...placeOn(edge, u + half)];
}

/** Where an edge crosses a bed's border, or that border moved by the margin. */
function crossings(border: IBedEdge, edge: IBedEdge, margin: number): Corner[] {
  const turn: number = edge.tx * border.nx + edge.tz * border.nz;
  if (turn === 0) return [];
  const gap: number =
    (edge.from.x - border.from.x) * border.nx +
    (edge.from.z - border.from.z) * border.nz;
  return placeOn(edge, (margin - gap) / turn);
}
