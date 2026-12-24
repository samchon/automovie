import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import type { IHumanTongueSupportQuery } from "./IHumanTongueSupportQuery";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";
import { reflectHumanTooth } from "./reflectHumanTooth";

/**
 * Lingual bound of each tongue section against the crowns beside it. The tongue has
 * one form for both sides, so the nearer crown of a pair bounds it.
 *
 * The surface between two sketches of a crown is taken as flat triangles
 * between their readings. The plane of the tongue section cuts each triangle in
 * a segment, and the part of it between the section's underside and dorsum
 * bounds the section's half width.
 *
 * @param teeth Placed crowns of both jaws.
 * @param queries Tongue sections along the length, mm.
 * @returns Per query the least lateral place of a crown beside the section, mm,
 *   or `Infinity` if no crown stands there.
 */
export function humanMouthCrownLingualBounds(
  teeth: readonly IAutoMovieHumanToothPlacement[],
  queries: readonly IHumanTongueSupportQuery[],
): number[] {
  const bounds: number[] = queries.map((): number => Infinity);
  const cut = (corners: readonly AutoMovieVector3Tuple[]): void =>
    queries.forEach((
      { x, from, to }: IHumanTongueSupportQuery,
      i: number,
    ): void => {
      const ends: [y: number, z: number][] = [];
      corners.forEach((a: AutoMovieVector3Tuple, k: number): void => {
        const b: AutoMovieVector3Tuple = corners[(k + 1) % corners.length]!;
        if (a[0] < x === b[0] < x) return;
        const t: number = (x - a[0]) / (b[0] - a[0]);
        ends.push([a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]);
      });
      if (ends.length !== 2) return;
      const [low, high] = ends.sort((a, b): number => a[0] - b[0]) as [[number, number], [number, number]];
      if (high[0] < from || low[0] > to) return;
      const rise: number = high[0] - low[0];
      for (const y of [Math.max(low[0], from), Math.min(high[0], to)]) {
        const t: number = rise > 0 ? (y - low[0]) / rise : 0;
        bounds[i] = Math.min(bounds[i]!, low[1] + t * (high[1] - low[1]));
      }
      if (rise === 0) bounds[i] = Math.min(bounds[i]!, high[1]);
    });

  for (const tooth of teeth) {
    if (tooth.crown.missing) continue;
    const crown: IHumanToothCrownSections = humanToothCrownSections(
      tooth.side === "left" ? reflectHumanTooth(tooth) : tooth,
    );
    const rings: AutoMovieVector3Tuple[][] = crown.rows.map(
      ({ above, outline }) =>
        outline.map((reading): AutoMovieVector3Tuple =>
          crown.at(above, reading),
        ),
    );
    rings.push(rings[0]!.map((): AutoMovieVector3Tuple => crown.tip));
    for (let r: number = 1; r < rings.length; ++r) {
      const [below, above] = [rings[r - 1]!, rings[r]!];
      below.forEach((point: AutoMovieVector3Tuple, k: number): void => {
        const next: number = (k + 1) % below.length;
        cut([point, below[next]!, above[next]!]);
        cut([point, above[next]!, above[k]!]);
      });
    }
  }
  return bounds;
}
