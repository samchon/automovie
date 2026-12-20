import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type {
  IAutoMovieHumanTrunkColumn,
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkSection,
  IAutoMovieNaturalCubicSpline,
} from "@automovie/interface";

import { humanMonotoneCubicPrepareInterpolate } from "../../loft-curves/monotone-cubic/humanMonotoneCubicPrepareInterpolate";
import { humanTrunkGlutealCleftAt } from "../trunk-gluteal-cleft/humanTrunkGlutealCleftAt";
import { HUMAN_TRUNK_GUIDES_SHARE } from "../trunk-guides/HUMAN_TRUNK_GUIDES_SHARE";
import { humanTrunkInguinalFoldAt } from "../trunk-inguinal-fold/humanTrunkInguinalFoldAt";
import { humanTrunkProfileBackCreate } from "../trunk-profile-back/humanTrunkProfileBackCreate";
import { humanTrunkProfileFrontCreate } from "../trunk-profile-front/humanTrunkProfileFrontCreate";

/**
 * The column through its keys.
 *
 * @param keys Landmark stations by strictly rising height.
 * @param crotch Height of the crotch ring, mm.
 * @param soft The inguinal fold's softness, mm.
 * @returns The column.
 */
export function humanTrunkColumnCreate(
  keys: IAutoMovieHumanTrunkKey[],
  crotch: number,
  soft: number,
): IAutoMovieHumanTrunkColumn.IColumn {
  function spline(
    pick: (k: IAutoMovieHumanTrunkKey) => number | null,
  ): ((y: number) => number) {
    const used: IAutoMovieHumanTrunkKey[] = keys.filter(
      (k: IAutoMovieHumanTrunkKey): boolean => pick(k) !== null,
    );
    const s: IAutoMovieNaturalCubicSpline = AutoMovieGeometryNaturalSpline.create(
      used.map((k: IAutoMovieHumanTrunkKey): number => k.y),
      used.map((k: IAutoMovieHumanTrunkKey): number => pick(k)!),
    );

    return (y: number): number => AutoMovieGeometryNaturalSpline.evaluate(s, y);
  }
  const widthKnots: [number, number][] = keys.map(
    (k: IAutoMovieHumanTrunkKey): [number, number] => [k.y, k.width],
  );
  const width: (y: number) => number =
    humanMonotoneCubicPrepareInterpolate(widthKnots);
  const middle: (y: number) => number = spline(
    (k: IAutoMovieHumanTrunkKey): number => k.middle,
  );
  const front: (y: number) => number =
    humanTrunkProfileFrontCreate(keys).at;
  const back: (y: number) => number =
    humanTrunkProfileBackCreate(keys).at;
  const squareFront: (y: number) => number = spline(
    (k: IAutoMovieHumanTrunkKey): number => k.squareFront,
  );
  const squareBack: (y: number) => number = spline(
    (k: IAutoMovieHumanTrunkKey): number => k.squareBack,
  );
  const anterior: (y: number) => number = spline(
    (k: IAutoMovieHumanTrunkKey): number => k.anterior,
  );
  const lo: number = keys[0]!.y;
  const hi: number = keys[keys.length - 1]!.y;

  return {
    keys,
    at: (raw: number): IAutoMovieHumanTrunkSection => {
      const y: number = Math.min(hi, Math.max(lo, raw));
      const w: number = width(y);
      const m: number = middle(y);
      const f: number = Math.max(m + 1, front(y));
      const b: number = Math.min(m - 1, back(y));

      // The anterior guide stays clear of the bust line and of the widest point.
      const a: number = Math.min(
        0.97,
        Math.max(
          HUMAN_TRUNK_GUIDES_SHARE.bustLine + 0.05,
          anterior(y),
        ),
      );
      const rise: number = y - crotch;

      return {
        y: raw,
        width: w,
        middle: m,
        front: f,
        back: b,
        squareFront: Math.max(1.2, squareFront(y)),
        squareBack: Math.max(1.2, squareBack(y)),
        anterior: a,
        foldFront: humanTrunkInguinalFoldAt(rise, f - m, soft, [
          HUMAN_TRUNK_GUIDES_SHARE.bustLine * w,
          a * w,
        ]),
        foldBack: humanTrunkGlutealCleftAt(rise, m - b, [
          HUMAN_TRUNK_GUIDES_SHARE.scapular * w,
          HUMAN_TRUNK_GUIDES_SHARE.posteriorAxillary * w,
        ]),
      };
    },
  };
}
