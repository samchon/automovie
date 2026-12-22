import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanCrownLawSketches } from "./humanCrownLawSketches";

/**
 * A crown's frame and its sketches: the kind's law (`HUMAN_MOUTH_PRIOR_CROWN`)
 * on the tooth's width, depth and height.
 *
 * The crown is widest mesiodistally at its proximal contacts, Wheeler's
 * width being the distance between them (Moorrees et al. 1957). Below them the
 * gingival embrasure opens: the width falls on the straight line from the
 * contacts to the cervical width.
 *
 * @param tooth The tooth's placement.
 */
export function humanToothCrownSections(
  tooth: IAutoMovieHumanToothPlacement,
): IHumanToothCrownSections {
  const { width, depth, height, neck, kind } = tooth.crown;
  const { contact } = HUMAN_MOUTH_PRIOR_CROWN[kind];
  const axis: AutoMovieVector3Tuple = [...tooth.axis];
  const v: AutoMovieVector3Tuple | null = V.unit(
    V.sub(tooth.out, V.scale(axis, V.dot(tooth.out, axis))),
  );
  if (v === null)
    throw new Error("tooth's labial direction lies along its axis");
  const u: AutoMovieVector3Tuple = V.cross(axis, v);
  const at = (above: number, [side, front]: AutoMovieVector2Tuple): AutoMovieVector3Tuple =>
    V.combine([[1, tooth.neck], [above, axis], [side, u], [front, v]]);
  return {
    axis, u, v, at,
    tip: at(height, [0, 0]),
    rows: humanCrownLawSketches(kind).map(({ at: share, readings }) => {
      const half: number =
        (share < contact ? neck + ((width - neck) * share) / contact : width) / 2;
      return {
        above: share * height,
        outline: readings.map(([side, front]): AutoMovieVector2Tuple => [side * half, front * depth]),
      };
    }),
  };
}
