import {
  AutoMovieGeometryPhysics,
  type AutoMovieGeometryPhysicsGjkTypes,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_MOUTH_CLOSED } from "../mouth/HUMAN_MOUTH_CLOSED";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * Free space required below the nominal occlusion. Each hull uses the
 * crown's width between its contacts on the arch. A crown meets those of its own
 * side.
 * The convex hull can overestimate the space needed between rounded cusps.
 *
 * @param teeth Placed crowns in the nominal bite.
 * @returns Downward translation of the entire lower arch, mm.
 */
export function humanBiteClearance(
  teeth: readonly IAutoMovieHumanToothPlacement[],
): number {
  // The first one only tells whether two solids are apart, the second one how far.
  const separated: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeGjk> =
    AutoMovieGeometryPhysics.preparePhysicalShapeGjk(0);
  const distance: typeof separated = AutoMovieGeometryPhysics.preparePhysicalShapeGjk();
  function row(jaw: "upper" | "lower"): IBoundedSolid[] {
    return teeth
      .filter(
        (tooth: IAutoMovieHumanToothPlacement): boolean => tooth.jaw === jaw && !tooth.crown.missing,
      )
      .map(hull);
  }
  const lower: IBoundedSolid[] = row("lower");
  const pairs: readonly IPair[] = row("upper")
    .flatMap((a) => lower.filter((b) => meetsBeside(a, b)).map((b): IPair => ({ a, b, height: b.maxY - a.minY })))
    // The pair that lies deepest in each other settles the drop, and the others are only tested.
    .sort((one, other) => other.height - one.height);
  let drop: number = 0;
  for (const { a, b, height } of pairs) {
    if (height - drop + reachOf(a, b) < 0) break;
    const points: readonly IAutoMovieVector3[] = b.solid.points;
    const slid: AutoMovieGeometryPhysicsGjkTypes.ISolid = { points: b.shiftedPoints, radius: b.solid.radius };
    function lay(slide: number): AutoMovieGeometryPhysicsGjkTypes.ISolid {
      for (let k: number = 0; k < points.length; ++k) b.shiftedPoints[k]!.y = points[k]!.y - slide;
      return slid;
    }
    const clear = (slide: number): boolean => separated(a.solid, lay(slide)).lower > 0;
    if (clear(drop)) continue;
    // The Minkowski difference is convex, so the vertical ray leaves it once, no later than where
    // the heights are apart. From there the lower crown may rise until it meets the plane that
    // separates both. Half a margin is left, so each place stays clear.
    const margin: number = a.solid.radius;
    let slide: number = height + 2 * (a.solid.radius + b.solid.radius);
    while (slide - drop > margin) {
      const { lower: gap, axis }: AutoMovieGeometryPhysicsGjkTypes.IBound = distance(a.solid, lay(slide));
      const rise: number = axis && axis.y > 0 ? (gap * V.length(axis)) / axis.y : 0;
      if (rise > margin) slide = Math.max(drop + margin / 2, slide - rise + margin / 2);
      else if (clear(slide - margin)) slide -= margin;
      else break;
    }
    drop = slide;
  }
  return drop * 1000;
}

/** Two crowns of one side, by how far the lower one reaches above the edge of the upper one. */
interface IPair {
  readonly a: IBoundedSolid;
  readonly b: IBoundedSolid;
  readonly height: number;
}

/** The distance at which two solids surely stay apart, with the rounding of their bounds. */
function reachOf(a: IBoundedSolid, b: IBoundedSolid): number {
  return a.solid.radius + b.solid.radius + 1e-12;
}

/** Whether two crowns of one side can meet when one of them moves up or down. */
function meetsBeside(a: IBoundedSolid, b: IBoundedSolid): boolean {
  const reach: number = reachOf(a, b);
  return a.side === b.side &&
    a.maxX + reach >= b.minX && b.maxX + reach >= a.minX &&
    a.maxZ + reach >= b.minZ && b.maxZ + reach >= a.minZ;
}

interface IBoundedSolid {
  readonly side: IAutoMovieHumanToothPlacement["side"];
  readonly solid: AutoMovieGeometryPhysicsGjkTypes.ISolid;
  readonly shiftedPoints: IAutoMovieVector3[];
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** Bound the crown by the readings of its sketches and its tip. */
function hull(tooth: IAutoMovieHumanToothPlacement): IBoundedSolid {
  const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
  const points: IAutoMovieVector3[] = [];
  const shiftedPoints: IAutoMovieVector3[] = [];
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  function append(place: AutoMovieVector3Tuple): void {
    const [x, y, z] = [place[0] / 1000, place[1] / 1000, place[2] / 1000];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
    points.push({ x, y, z });
    shiftedPoints.push({ x, y, z });
  }
  append(crown.tip);
  for (const { above, outline } of crown.rows)
    for (const reading of outline) append(crown.at(above, reading));
  return {
    side: tooth.side,
    solid: { points, radius: HUMAN_MOUTH_CLOSED / 1000 },
    shiftedPoints,
    minX,
    maxX,
    minY,
    maxY,
    minZ,
    maxZ,
  };
}
