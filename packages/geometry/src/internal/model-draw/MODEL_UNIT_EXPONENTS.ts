import type { AutoMovieModelUnit } from "@automovie/interface";

/**
 * Each named unit as powers of kilogram, metre, second and degree. A degree has
 * no dimension, and its own column keeps it from being added to a plain ratio.
 *
 * @reference BIPM, The International System of Units, 9th edition, tables 2 and
 *   4: the base units, and the newton and joule in them.
 */
export const MODEL_UNIT_EXPONENTS: Readonly<
  Record<AutoMovieModelUnit | "kg/s2", readonly [number, number, number, number]>
> = {
  "": [0, 0, 0, 0],
  m: [0, 1, 0, 0],
  m2: [0, 2, 0, 0],
  m3: [0, 3, 0, 0],
  s: [0, 0, 1, 0],
  "m/s": [0, 1, -1, 0],
  "m3/s": [0, 3, -1, 0],
  kg: [1, 0, 0, 0],
  "kg/m": [1, -1, 0, 0],
  "kg/m2": [1, -2, 0, 0],
  "kg/m3": [1, -3, 0, 0],
  "kg/s2": [1, 0, -2, 0],
  degrees: [0, 0, 0, 1],
  N: [1, 1, -2, 0],
  J: [1, 2, -2, 0],
};
