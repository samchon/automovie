import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * The labial half of one crown's sketches in plan as `[x, z]`, mm, for bounding
 * the anterior vestibule wall's sweep past the crown.
 *
 * It includes the mesial and distal corners, so a turned lateral incisor or
 * canine stays behind the wall with its whole face.
 */
export function humanMouthCrownLabialSupport(
  tooth: IAutoMovieHumanToothPlacement,
): [number, number][] {
  const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
  return crown.rows.flatMap(({ above, outline }): [number, number][] =>
    outline.slice(0, outline.length / 2 + 1).map(
      (reading): [number, number] => {
        const [x, , z]: AutoMovieVector3Tuple = crown.at(above, reading);
        return [x, z];
      },
    ),
  );
}
