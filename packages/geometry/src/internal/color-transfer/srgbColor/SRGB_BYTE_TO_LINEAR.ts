import { powBinary64 } from "../../binary64/binary64Operations";

/**
 * Linear value of each byte from 0 through 255 of an sRGB channel.
 *
 * The electro-optical transfer function of IEC 61966-2-1 with the standard's own constants (`0.04045`,
 * `12.92`, `0.055`, `1.055`, `2.4`, dimensionless on `[0, 1]`), so the decode is answerable to the
 * specification instead of to a renderer's rounding. A byte has no other values, so nothing is
 * interpolated.
 *
 * @reference IEC 61966-2-1:1999, "Multimedia systems and equipment - Colour measurement and
 *   management - Part 2-1: Default RGB colour space - sRGB".
 */
export const SRGB_BYTE_TO_LINEAR: ArrayLike<number> = Float64Array.from(
  { length: 256 },
  (_, byte: number): number => {
    const component: number = byte / 255;
    return component <= 0.04045
      ? component / 12.92
      : powBinary64((component + 0.055) / 1.055, 2.4);
  },
);
