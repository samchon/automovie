import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * The lower arch's lingual curve in plan at its occlusal end: the lingual
 * middle of the sketch below each lower crown's last (`humanToothCrownSections`),
 * read on the +Z side as `[forward place, half width]` and joined by straight
 * lines from the last molar to the central incisor. The last sketch only rounds
 * the edge.
 *
 * A crown's neck leans in with its inclination, so its cervical lingual points
 * step where the inclination changes. Its occlusal end stands on the arch.
 *
 * @param teeth The teeth.
 * @returns The curve's points by increasing forward place, mm.
 */
export function humanMouthLingualCurve(
  teeth: readonly IAutoMovieHumanToothPlacement[],
): [number, number][] {
  const points: [number, number][] = teeth
    .filter(
      (tooth: IAutoMovieHumanToothPlacement): boolean =>
        tooth.jaw === "lower" && tooth.neck[2] > 0,
    )
    .map((tooth: IAutoMovieHumanToothPlacement): [number, number] => {
      const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
      const { above, outline } = crown.rows.at(-2)!;
      const [x, , z]: AutoMovieVector3Tuple = crown.at(above, outline[(3 * outline.length) / 4]!);
      return [x, z];
    })
    .sort((a: [number, number], b: [number, number]): number => a[0] - b[0]);
  if (points.length < 2)
    throw new Error("lingual curve requires two lower crowns on a side");
  return points;
}
