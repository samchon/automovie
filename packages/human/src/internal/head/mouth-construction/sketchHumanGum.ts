import {
  AutoMovieGeometrySolidVector as V,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanDentition,
  IAutoMovieHumanToothPlacement,
} from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_GINGIVA } from "../mouth-prior/HUMAN_MOUTH_PRIOR_GINGIVA";
import { HUMAN_MOUTH_ACCURACY } from "../mouth/HUMAN_MOUTH_ACCURACY";
import { humanMouthCell } from "./humanMouthCell";

/**
 * Draw the gum of one jaw as a tube along its arch, in millimetres.
 *
 * One sketch stands at the middle of every tooth and one at every contact. At
 * a tooth the margin meets the crown at its neck, or as far below it as the gum
 * has receded. Between two teeth the papilla rises to its share of the crowns'
 * height. Where a tooth is lost, the gum closes over the ridge without one. Away
 * from the teeth the gum covers `HUMAN_MOUTH_PRIOR_GINGIVA` beyond the neck.
 *
 * ESTIMATE. The gum closes three millimetres behind the last molar. The two
 * outlines are drawn, and their roundest part has 0.6 of the half thickness as
 * radius.
 *
 * @param teeth Teeth of one jaw, each side from the midline back.
 * @param gum Form of the gums.
 * @param accuracy Greatest distance between the mesh and the gum, millimetres.
 */
export function sketchHumanGum(
  teeth: readonly IAutoMovieHumanToothPlacement[],
  gum: Required<IAutoMovieHumanDentition.IGum>,
  accuracy: number = HUMAN_MOUTH_ACCURACY,
): AutoMovieGeometryLoftAssembly.ISketch {
  const row = (
    origin: AutoMovieVector3Tuple, out: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple,
    half: number, crest: number, bare: number, outline: readonly AutoMovieVector2Tuple[],
  ): AutoMovieVector3Tuple[] => outline.map(
    ([outward, rise]): AutoMovieVector3Tuple =>
      V.combine([
        [1, origin],
        [outward * half, out],
        [rise * (rise > 0 ? crest : Math.max(HUMAN_MOUTH_PRIOR_GINGIVA - bare, MARGIN)) - bare, axis],
      ]),
  );
  const bareOf = ({ crown }: IAutoMovieHumanToothPlacement): number => crown.recession ?? 0;
  const side = (
    tooth: IAutoMovieHumanToothPlacement,
    sign: 1 | -1,
  ): AutoMovieVector3Tuple =>
    V.add(tooth.neck, V.scale(tooth.along, (sign * tooth.crown.width) / 2));
  const half = ({ crown }: IAutoMovieHumanToothPlacement): number => crown.depth / 2 +
    gum.thickness;

  // Two neighbours share the sketch at their contact. `from` is the end of the
  // first that faces the second.
  const contact = (
    a: IAutoMovieHumanToothPlacement, b: IAutoMovieHumanToothPlacement, from: 1 | -1,
  ): AutoMovieVector3Tuple[] => row(
    V.scale(V.add(side(a, from), side(b, -1)), 0.5),
    V.unit(V.add(a.out, b.out))!,
    V.unit(V.add(a.axis, b.axis))!,
    (half(a) + half(b)) / 2,
    a.crown.missing || b.crown.missing
      ? MARGIN
      : (gum.papilla * (a.crown.height + b.crown.height)) / 2,
    (bareOf(a) + bareOf(b)) / 2,
    BETWEEN,
  );
  // From the midline back, without the contact there.
  const run = (
    one: readonly IAutoMovieHumanToothPlacement[],
  ): AutoMovieVector3Tuple[][] => one.flatMap(
    (tooth, i): AutoMovieVector3Tuple[][] => {
      const next: IAutoMovieHumanToothPlacement | undefined = one[i + 1];
      return [
        row(tooth.neck, tooth.out, tooth.axis, half(tooth), MARGIN, bareOf(tooth), BESIDE),
        next
          ? contact(tooth, next, 1)
          : row(side(tooth, 1), tooth.out, tooth.axis, 0.85 * half(tooth), MARGIN, bareOf(tooth), BESIDE),
      ];
    },
  );
  const close = (last: IAutoMovieHumanToothPlacement): AutoMovieVector3Tuple => V.combine([
    [1, side(last, 1)],
    [3, last.along],
    [-HUMAN_MOUTH_PRIOR_GINGIVA / 2, last.axis],
  ]);
  const [left, right] = (["left", "right"] as const).map((name): IAutoMovieHumanToothPlacement[] =>
    teeth.filter((tooth) => tooth.side === name)) as [
      IAutoMovieHumanToothPlacement[], IAutoMovieHumanToothPlacement[],
    ];
  return {
    detail: humanMouthCell(0.6 * Math.min(...teeth.map(half)), accuracy),
    start: close(left.at(-1)!),
    end: close(right.at(-1)!),
    rows: [...run(left).reverse(), contact(right[0]!, left[0]!, -1), ...run(right)],
  };
}

/** Height of the sketch over the neck inside the crown, mm. */
const MARGIN: number = 0.5;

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
