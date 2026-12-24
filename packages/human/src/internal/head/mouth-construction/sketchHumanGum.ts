import {
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";

/**
 * Draw the gum of one jaw as a tube along its arch, in millimetres.
 *
 * One sketch stands at the middle of every tooth and one at every contact. At
 * a tooth the margin meets the crown at its neck. Between two teeth the papilla
 * rises to 0.42 of the crown's height. Away from the teeth the gum covers
 * `HUMAN_MOUTH_PRIOR_GINGIVA` beyond the neck.
 *
 * ESTIMATE. The gum stands one millimetre outside the crown, the thickness of
 * free gingiva, and closes three millimetres behind the last molar. The two
 * outlines are drawn. Bounds: the gum stays within the mucosa's clearance
 * (`HUMAN_MOUTH_PRIOR_MUCOSA`) that the vestibule and the tongue keep.
 *
 * @param teeth Teeth of one jaw on the +Z side, from the midline back.
 * @reference Chu, Tarnow, Tan and Stappert 2009, Int J Periodontics Restorative
 *   Dent 29:321-327, abstract: the papilla's share of the crown's height.
 */
export function sketchHumanGum(
  teeth: readonly IAutoMovieHumanToothPlacement[],
): AutoMovieGeometryLoftAssembly.ISketch {
  const row = (
    origin: AutoMovieVector3Tuple, out: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple,
    half: number, crest: number, outline: readonly AutoMovieVector2Tuple[],
  ): AutoMovieVector3Tuple[] => outline.map(
    ([outward, rise]): AutoMovieVector3Tuple =>
      V.combine([
        [1, origin],
        [outward * half, out],
        [rise * (rise > 0 ? crest : HUMAN_MOUTH_PRIOR_GINGIVA), axis],
      ]),
  );
  const side = (
    tooth: IAutoMovieHumanToothPlacement,
    sign: 1 | -1,
  ): AutoMovieVector3Tuple =>
    V.add(tooth.neck, V.scale(tooth.along, (sign * tooth.crown.width) / 2));
  const half = ({ crown }: IAutoMovieHumanToothPlacement): number => crown.depth / 2 +
    FREE;

  // Two neighbours share the sketch at their contact. The central incisor
  // shares its first with its reflection.
  const contact = (
    a: IAutoMovieHumanToothPlacement, b: IAutoMovieHumanToothPlacement, origin: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple[] => row(
    origin,
    V.unit(V.add(a.out, b.out))!,
    V.unit(V.add(a.axis, b.axis))!,
    (half(a) + half(b)) / 2,
    (PAPILLA * (a.crown.height + b.crown.height)) / 2,
    BETWEEN,
  );
  const [first, last] = [teeth[0]!, teeth.at(-1)!];
  const [x, y]: AutoMovieVector3Tuple = side(first, -1);
  const right: AutoMovieVector3Tuple[][] = teeth.flatMap(
    (tooth, i): AutoMovieVector3Tuple[][] => {
      const next: IAutoMovieHumanToothPlacement | undefined = teeth[i + 1];
      return [
        row(tooth.neck, tooth.out, tooth.axis, half(tooth), MARGIN, BESIDE),
        next
          ? contact(
              tooth,
              next,
              V.scale(V.add(side(tooth, 1), side(next, -1)), 0.5),
            )
          : row(
              side(tooth, 1),
              tooth.out,
              tooth.axis,
              0.85 * half(tooth),
              MARGIN,
              BESIDE,
            ),
      ];
    },
  );
  const end: AutoMovieVector3Tuple = V.combine([
    [1, side(last, 1)],
    [3, last.along],
    [-HUMAN_MOUTH_PRIOR_GINGIVA / 2, last.axis],
  ]);
  return {
    detail: 0.8,
    start: reflect(end),
    end,
    rows: [
      ...right.map((points): AutoMovieVector3Tuple[] => points.map(reflect)).reverse(),
      contact(
        first,
        { ...first, out: reflect(first.out), axis: reflect(first.axis) },
        [x, y, 0],
      ),
      ...right,
    ],
  };
}

function reflect([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  return [x, y, -z];
}

/** Thickness of the free gingiva outside the crown, mm. */
const FREE: number = 1;
/** Height of the sketch over the neck inside the crown, mm. */
const MARGIN: number = 0.5;
/** Papilla's height as a share of the crown's. */
const PAPILLA: number = 0.42;

/**
 * Places round the gum at a tooth and at a contact, from the lip round the
 * crest to the tongue: shares of the half thickness, and of the crest's height
 * above the neck or of the gum's depth below it.
 */
const BESIDE: readonly AutoMovieVector2Tuple[] = [
  [1, -0.4],
  [0.84, 0.5],
  [0, 1],
  [-0.84, 0.5],
  [-1, -0.4],
  [-0.7, -0.9],
  [0, -1],
  [0.7, -0.9],
];
const BETWEEN: readonly AutoMovieVector2Tuple[] = [
  [0.95, -0.4],
  [0.62, 0.5],
  [0, 1],
  [-0.62, 0.5],
  [-0.95, -0.4],
  [-0.7, -0.9],
  [0, -1],
  [0.7, -0.9],
];
