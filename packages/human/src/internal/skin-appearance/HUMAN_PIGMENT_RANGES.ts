/** Least and most melanin and blood of skin that the pigmentation contract admits, volume fractions. */
export const HUMAN_PIGMENT_RANGES: Readonly<Record<"haemoglobin" | "melanin", readonly [least: number, most: number]>> = {
  melanin: [0, 0.5],
  haemoglobin: [0.001, 0.32],
};
