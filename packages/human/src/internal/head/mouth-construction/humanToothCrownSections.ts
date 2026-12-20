import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import type { IHumanMouthCrownLaw } from "../mouth-prior/IHumanMouthCrownLaw";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanToothCrownLawRows } from "./humanToothCrownLawRows";

/**
 * A crown's frame and held sections: the kind's crown law
 * (`HUMAN_MOUTH_PRIOR_CROWN`) on the tooth's Wheeler width and depth, the
 * chart's `u` mesiodistal and `v` labial. The neck's section is Wheeler's
 * cervical width and the crown's depth, centred on the axis.
 *
 * The crown is widest mesiodistally at its proximal contacts, Wheeler's
 * width being the distance between them (Moorrees), so a section at the
 * law's contact height spans the whole width, its reaches read on the line
 * between the law's neighbouring sections. Below it the gingival embrasure
 * opens: the width falls on the straight line from the contacts to the
 * neck's cervical width (docs/sources/makehuman-oral-proxies.md).
 *
 * @param tooth The tooth's placement.
 * @returns The frame and the held sections, the neck's first.
 */
export function humanToothCrownSections(
  tooth: IAutoMovieHumanToothPlacement,
): IHumanToothCrownSections {
  const law: IHumanMouthCrownLaw = HUMAN_MOUTH_PRIOR_CROWN[tooth.crown.kind];
  const axis: AutoMovieVector3Tuple = [...tooth.axis] as AutoMovieVector3Tuple;
  const v: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    AutoMovieGeometrySolidVector.sub(
      tooth.out,
      AutoMovieGeometrySolidVector.scale(
        axis,
        AutoMovieGeometrySolidVector.dot(tooth.out, axis),
      ),
    ),
  );
  if (v === null)
    throw new Error("tooth's labial direction lies along its axis");
  const { width, depth, height, neck } = tooth.crown;

  const cervical: number = neck / width;
  const rows: [number, number, number, number][] = humanToothCrownLawRows(law);
  return {
    axis,
    u: AutoMovieGeometrySolidVector.cross(axis, v),
    v,
    shoulder: law.shoulder,
    held: rows.map(
      (
        [share, w, labial, lingual]: [number, number, number, number],
      ): [number, number, number, number] => [
        share * height,
        (width / 2) *
          (share <= law.contact
            ? cervical + ((1 - cervical) * share) / law.contact
            : w),
        labial * depth,
        lingual * depth,
      ],
    ),
  };
}
