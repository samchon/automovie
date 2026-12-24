import type { AutoMovieArchetypeRadio } from "../../models/props/instrument/AutoMovieArchetypeRadio";

/**
 * A two-way radio with each of its four batteries.
 *
 * @reference Motorola, CP200d specification sheet,
 *   https://www.daywireless.com/downloads/motorola/motorola_cp200d_specsheet.pdf.
 */
export const RADIO_MODELS: Readonly<
  Record<
    AutoMovieArchetypeRadio.Model,
    Readonly<Record<AutoMovieArchetypeRadio.Dimension, number>>
  >
> = {
  nimh1400: {
    width: 0.0615,
    height: 0.1277,
    thickness: 0.042,
    mass: 0.406,
  },
  liIon1600: {
    width: 0.0615,
    height: 0.1277,
    thickness: 0.039,
    mass: 0.341,
  },
  liIon2250: {
    width: 0.0615,
    height: 0.1277,
    thickness: 0.044,
    mass: 0.346,
  },
  liIon2900: {
    width: 0.0615,
    height: 0.1277,
    thickness: 0.044,
    mass: 0.348,
  },
};
