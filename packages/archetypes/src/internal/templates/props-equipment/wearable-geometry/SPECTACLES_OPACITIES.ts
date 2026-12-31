import type { AutoMovieArchetypeSpectacles } from "../../../../templates/props/AutoMovieArchetypeSpectacles";

/** Estimated opacity of each clear part of a style, which its author may replace. */
export const SPECTACLES_OPACITIES: Readonly<
  Record<
    AutoMovieArchetypeSpectacles.Style,
    Readonly<Record<AutoMovieArchetypeSpectacles.Clear, number>>
  >
> = {
  eyeglasses: { lens: 0.32, pads: 0.6 },
  sunglasses: { lens: 0.85, pads: 0.6 },
  reading: { lens: 0.18, pads: 0.6 },
};
