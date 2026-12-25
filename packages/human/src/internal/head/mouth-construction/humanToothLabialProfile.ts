import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownSections } from "./humanToothCrownSections";

/**
 * A crown's labial face as built: the labial middle of each of its sketches
 * (`humanToothCrownSections`), forward place and height, from the neck to the
 * last sketch before the edge.
 *
 * The crown narrows toward its edge and leans labially by its kind's
 * inclination, so its face stands neither at the crown's centre plus half its
 * depth nor along its axis.
 *
 * @param tooth The tooth's placement.
 * @returns `[x, y]` per sketch, the neck's first, mm.
 */
export function humanToothLabialProfile(
  tooth: IAutoMovieHumanToothPlacement,
): [number, number][] {
  const crown: IHumanToothCrownSections = humanToothCrownSections(tooth);
  return crown.rows.map(({ above, outline }): [number, number] => {
    const [x, y]: AutoMovieVector3Tuple = crown.at(
      above,
      outline[outline.length / 4]!,
    );
    return [x, y];
  });
}
