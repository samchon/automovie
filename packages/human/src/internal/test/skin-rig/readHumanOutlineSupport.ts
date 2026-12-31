import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";

interface IHit {
  readonly owner: string;
  readonly row: number;
  readonly column: number;
  readonly heights: readonly [number, number];
  readonly reach: number;
}

/** Two leading columns in a horizontal cut through the retained rows, in millimetres. */
export function readHumanOutlineSupport(
  sketches: Readonly<Record<string, Pick<IHumanSkinSketch, "rows">>>, height: number, degrees: number, right: boolean = false,
): readonly IHit[] {
  const angle: number = degrees * Math.PI / 180;
  const x: number = Math.abs(degrees) === 90 ? 0 : AutoMovieGeometryMath.cos(angle);
  const z: number = degrees === 180 ? 0 : Math.abs(degrees) === 90 ? Math.sign(degrees) : AutoMovieGeometryMath.sin(angle);
  const hits: IHit[] = [];
  for (const [owner, { rows }] of Object.entries(sketches)) {
    // A right leg is already in left coordinates. Reflect only the complete trunk.
    const side: number = right && owner === "trunk" ? -x : x;
    for (let row: number = 1; row < rows.length; ++row) {
      const above = rows[row]!;
      for (let column: number = 0; column < above.length; ++column) {
        const a: AutoMovieVector3Tuple = rows[row - 1]![column]!;
        const b: AutoMovieVector3Tuple = above[column]!;
        if ((a[1] < height) === (b[1] < height)) continue;
        const t: number = (height - a[1]) / (b[1] - a[1]);
        const reach: number = side * (a[0] + t * (b[0] - a[0])) + z * (a[2] + t * (b[2] - a[2]));
        if (hits.length === 2 && reach <= hits[1]!.reach) continue;
        const index: number = hits.length && reach <= hits[0]!.reach ? 1 : 0;
        hits.splice(index, 0, { owner, row, column, heights: [a[1], b[1]], reach });
        if (hits.length > 2) hits.pop();
      }
    }
  }
  return hits;
}
