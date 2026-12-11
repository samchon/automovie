import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import { humanMouthContactAt } from "../head/mouth/humanMouthContactAt";
import { humanMouthVestibuleWall } from "../head/mouth/humanMouthVestibuleWall";

/**
 * Where a point of the mouth's lining is bound (generalization.md, Mouth).
 *
 * The occlusal plane is the contact line carried back from the vestibule's
 * front wall along the cant. Past the fornix on its side of the plane, the
 * upper fornix's height over the contact line above it or the lower fornix's
 * depth under it at the midline, the lining is the alveolar mucosa bound to
 * the bone: all the jaw's below the plane, none above. Between the fornices it
 * is free, and the skin's preparation fills it harmonically from its bounds
 * and the lips' rims (`fillHumanMouthLining`).
 *
 * @param mouth The mouth, millimetres.
 * @param point The point, millimetres.
 * @returns The jaw's share of the bone on the point's side of the plane, and
 *   whether the point is bound to it.
 */
export function humanMouthLiningBinding(
  mouth: IAutoMovieHumanOralAnatomy,
  point: readonly [number, number, number],
): { share: 0 | 1; bound: boolean } {
  const z: number = Math.abs(point[2]);
  const plane: number =
    humanMouthContactAt(mouth, z) +
    mouth.cant * Math.max(0, humanMouthVestibuleWall(mouth, z) - point[0]);
  const rise: number = point[1] - plane;
  return rise >= 0
    ? {
        share: 0,
        bound:
          rise >= mouth.vestibule.y + mouth.vestibule.up - mouth.contact[0]!,
      }
    : {
        share: 1,
        bound:
          -rise >= mouth.contact[0]! - (mouth.vestibule.y - mouth.vestibule.down),
      };
}
