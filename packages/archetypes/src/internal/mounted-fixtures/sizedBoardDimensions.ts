import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeBoard } from "../../architecture/AutoMovieArchetypeBoard";

/**
 * A kind's standard sizes as model records, each its height and width in
 * metres.
 * Parameter names: The kind's sizes, its default first.
 * Returns: Each size's figures, in the given order.
 */
export function sizedBoardDimensions(
  names: readonly AutoMovieArchetypeBoard.Size[],
): Readonly<
  Partial<
    Record<
      AutoMovieArchetypeBoard.Size,
      Readonly<Partial<Record<AutoMovieArchetypeBoard.Dimension, number>>>
    >
  >
> {
  return Object.fromEntries(
    names.map((name: AutoMovieArchetypeBoard.Size) => [
      name,
      {
        height: INCHES[name][0] * AutoMovieArchetypeUnits.INCH,
        width: INCHES[name][1] * AutoMovieArchetypeUnits.INCH,
      },
    ]),
  );
}

/**
 * Each standard size read, height and width in inches: Ghent M1's by its own
 * figures, Claridge's and Ghent 059's by their feet.
 */
const INCHES: Readonly<
  Record<AutoMovieArchetypeBoard.Size, readonly [number, number]>
> = {
  "24x36-7/16": [24, 36 + 7 / 16],
  "36-7/16x48-15/32": [36 + 7 / 16, 48 + 15 / 32],
  "36-7/16x60-15/32": [36 + 7 / 16, 60 + 15 / 32],
  "48-15/32x48-15/32": [48 + 15 / 32, 48 + 15 / 32],
  "48-15/32x60-15/32": [48 + 15 / 32, 60 + 15 / 32],
  "48-15/32x72-1/2": [48 + 15 / 32, 72 + 1 / 2],
  "48-15/32x87-29/32": [48 + 15 / 32, 87 + 29 / 32],
  "48-15/32x96-17/32": [48 + 15 / 32, 96 + 17 / 32],
  "48-15/32x120-19/32": [48 + 15 / 32, 120 + 19 / 32],
  "48-15/32x144-19/32": [48 + 15 / 32, 144 + 19 / 32],
  "48-15/32x192-19/32": [48 + 15 / 32, 192 + 19 / 32],
  "2x3ft": [24, 36],
  "2x4ft": [24, 48],
  "3x4ft": [36, 48],
  "3x5ft": [36, 60],
  "4x4ft": [48, 48],
  "4x5ft": [48, 60],
  "4x6ft": [48, 72],
  "4x8ft": [48, 96],
  "4x10ft": [48, 120],
  "4x12ft": [48, 144],
  "4x14ft": [48, 168],
  "4x16ft": [48, 192],
};
