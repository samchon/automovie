import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_CROWN } from "../mouth-prior/HUMAN_MOUTH_PRIOR_CROWN";
import type { IHumanToothCrownSections } from "./IHumanToothCrownSections";
import { humanCrownLawSketches } from "./humanCrownLawSketches";
import { humanCrownReach } from "./humanCrownReach";
import { humanToothLabialAxis } from "./humanToothLabialAxis";

/**
 * A crown's frame and its sketches: the kind's law (`HUMAN_MOUTH_PRIOR_CROWN`)
 * on the tooth's width, depth and height.
 *
 * The crown's width is the greatest distance between its mesial and distal
 * contact points, so the crown is widest at its contacts. Below them the
 * gingival embrasure opens: the width falls on the straight line from the
 * contacts to the cervical width.
 *
 * Wear cuts the crown square to its axis. The last sketch then lies just under the
 * cut, read between the sketches of the whole crown.
 *
 * @param tooth The tooth's placement.
 * @reference Rakhshan, Ghorbanyjavadpour and Ashoori 2022, Biomed Res Int
 *   2022:8381436, doi:10.1155/2022/8381436: the definition of the width.
 */
export function humanToothCrownSections(
  tooth: IAutoMovieHumanToothPlacement,
): IHumanToothCrownSections {
  const { width, depth, height, neck, kind } = tooth.crown;
  const { contact } = HUMAN_MOUTH_PRIOR_CROWN[kind];
  const axis: AutoMovieVector3Tuple = [...tooth.axis];
  const v: AutoMovieVector3Tuple = humanToothLabialAxis(axis, tooth.out);
  const origin: AutoMovieVector3Tuple = tooth.neck;
  const u: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(axis, v);
  const at = (
    above: number,
    [side, front]: AutoMovieVector2Tuple,
  ): AutoMovieVector3Tuple =>
    AutoMovieGeometrySolidVector.combine([
      [1, origin],
      [above, axis],
      [side, u],
      [front, v],
    ]);
  const rows: IHumanToothCrownSections["rows"] =
    humanCrownLawSketches(kind).map(({ at: share, readings }) => {
      const half: number =
        (share < contact ? neck + ((width - neck) * share) / contact : width) / 2;
      return {
        above: share * height,
        outline: readings.map(([side, front]): AutoMovieVector2Tuple => [side * half, front * depth]),
      };
    });
  const reach: number = humanCrownReach(tooth.crown);
  return {
    axis,
    u,
    v,
    at,
    tip: at(reach, [0, 0]),
    rows: reach < height ? cut(rows, height, reach - RIM * height) : rows,
  };
}

/** End the sketches at a height above the neck. The whole crown closes in a point at its own height. */
function cut(
  rows: IHumanToothCrownSections["rows"],
  height: number,
  above: number,
): IHumanToothCrownSections["rows"] {
  const kept: IHumanToothCrownSections["rows"] = rows.filter(
    (row) => row.above < above,
  );
  const from: IHumanToothCrownSections["rows"][number] = kept.at(-1)!;
  const to: IHumanToothCrownSections["rows"][number] =
    rows[kept.length] ??
      { above: height, outline: from.outline.map((): AutoMovieVector2Tuple => [0, 0]) };
  const share: number = (above - from.above) / (to.above - from.above);
  return [
    ...kept,
    {
      above,
      outline: from.outline.map(
        ([side, front], i): AutoMovieVector2Tuple => [
          side + share * (to.outline[i]![0] - side),
          front + share * (to.outline[i]![1] - front),
        ],
      ),
    },
  ];
}

/** Own: rounding of a worn edge, a share of the crown's height. */
const RIM: number = 0.02;
