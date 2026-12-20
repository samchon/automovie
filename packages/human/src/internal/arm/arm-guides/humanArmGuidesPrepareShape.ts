import { AutoMovieGeometryNaturalSpline } from "@automovie/geometry";
import type {
  IAutoMovieHumanArmGuides,
  IAutoMovieHumanArmPiece,
  IAutoMovieHumanArmTube,
  IAutoMovieNaturalCubicSpline,
  IAutoMoviePolarSector,
} from "@automovie/interface";

import { HUMAN_ARM_GUIDES_ANGLES } from "./HUMAN_ARM_GUIDES_ANGLES";

/**
 * Prepare the station splines for the normalized sections of these spans.
 *
 * @param pieces The spans, proximal to distal.
 */
export function humanArmGuidesPrepareShape(
  pieces: readonly IAutoMovieHumanArmPiece[],
): IAutoMovieHumanArmGuides.ShapeResult {
  const rows: IAutoMovieHumanArmPiece.IRow[] = [];

  for (const piece of pieces)
    for (const row of piece.rows) {
      const last: IAutoMovieHumanArmPiece.IRow | undefined =
        rows[rows.length - 1];

      // The distal span's first row is the proximal span's last.
      if (last === undefined || row.s - last.s > MERGE) rows.push(row);
    }

  const xs: number[] = rows.map(
    (r: IAutoMovieHumanArmPiece.IRow): number => r.s,
  );
  const splines: IAutoMovieNaturalCubicSpline[] = Array.from(
    { length: CHANNELS },
    (_: unknown, k: number): IAutoMovieNaturalCubicSpline =>
      AutoMovieGeometryNaturalSpline.create(
        xs,
        rows.map((r: IAutoMovieHumanArmPiece.IRow): number => r.channels[k]!),
      ),
  );
  const lo: number = xs[0]!;
  const hi: number = xs[xs.length - 1]!;

  return (s: number): IAutoMovieHumanArmTube.IShape => {
    const at: number = Math.min(hi, Math.max(lo, s));
    const v: number[] = splines.map(
      (sp: IAutoMovieNaturalCubicSpline): number =>
        AutoMovieGeometryNaturalSpline.evaluate(sp, at),
    );

    return {
      guides: HUMAN_ARM_GUIDES_ANGLES.map(
        (angle: number, j: number): IAutoMoviePolarSector.IGuide => ({
          angle,
          value: v[3 * j]!,
          slope: v[3 * j + 1]!,
          curvature: v[3 * j + 2]!,
        }),
      ),
      fullness: [v[12]!, v[13]!, v[14]!, v[15]!],
    };
  };
}

/**
 * Channels of a row: four guides' three numbers and four sectors' one.
 */
const CHANNELS: number = 16;

/**
 * Walk lengths closer than this are one row, mm: a copied boundary row is exact to rounding.
 */
const MERGE: number = 1e-6;
