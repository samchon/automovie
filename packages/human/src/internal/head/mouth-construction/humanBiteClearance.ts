import {
  AutoMovieGeometryPhysics,
  type AutoMovieGeometryPhysicsGjkTypes,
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
 * crown's width between its contacts on the arch. The two quadrants mirror
 * each other, so the right half determines the slide for both.
 * The convex hull can overestimate the space needed between rounded cusps.
 *
 * @param teeth Placed crowns in the nominal bite.
 * @returns Downward translation of the entire lower arch, mm.
 */
export function humanBiteClearance(
  teeth: readonly IAutoMovieHumanToothPlacement[],
): number {
  const distance: ReturnType<typeof AutoMovieGeometryPhysics.preparePhysicalShapeGjk> =
    AutoMovieGeometryPhysics.preparePhysicalShapeGjk(0);
  const right: IAutoMovieHumanToothPlacement[] = teeth.filter(
    (tooth: IAutoMovieHumanToothPlacement): boolean => tooth.neck[2] > 0,
  );
  function row(jaw: "upper" | "lower"): IBoundedSolid[] {
    return right
      .filter(
        (tooth: IAutoMovieHumanToothPlacement): boolean => tooth.jaw === jaw,
      )
      .map(hull);
  }
  const upper: IBoundedSolid[] = row("upper");
  const lower: IBoundedSolid[] = row("lower");
  let drop: number = 0;
  for (let ai: number = 0; ai < upper.length; ++ai) {
    const a: IBoundedSolid = upper[ai]!;
    for (let bi: number = 0; bi < lower.length; ++bi) {
      const b: IBoundedSolid = lower[bi]!;
      const sep: number = a.solid.radius + b.solid.radius + 1e-12;
      if (
        a.maxX + sep < b.minX ||
        b.maxX + sep < a.minX ||
        a.maxZ + sep < b.minZ ||
        b.maxZ + sep < a.minZ ||
        b.maxY - drop + sep < a.minY
      )
        continue;
      const bPoints: readonly IAutoMovieVector3[] = b.solid.points;
      const shiftedPoints: IAutoMovieVector3[] = b.shiftedPoints;
      const shiftedSolid: AutoMovieGeometryPhysicsGjkTypes.ISolid = {
        points: shiftedPoints,
        radius: b.solid.radius,
      };
      function clear(slide: number): boolean {
        for (let k: number = 0; k < bPoints.length; ++k) {
          shiftedPoints[k]!.y = bPoints[k]!.y - slide;
        }
        return distance(a.solid, shiftedSolid).lower > 0;
      }
      if (clear(drop)) continue;
      // The Minkowski difference is convex. On the vertical ray from an
      // occupied point it ends once, no later than separated height ranges.
      let low: number = drop;
      let high: number = b.maxY - a.minY +
        2 * (a.solid.radius +
        b.solid.radius);
      while (high - low > a.solid.radius) {
        const middle: number = (low + high) / 2;
        if (clear(middle)) high = middle;
        else low = middle;
      }
      drop = high;
    }
  }
  return drop * 1000;
}

interface IBoundedSolid {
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
