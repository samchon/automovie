import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";

/**
 * Handheld devices, each with its own measures and mass.
 *
 * A camera's thickness is its body without the lens and its depth has the lens.
 * Its mass includes the battery and the card.
 *
 * @reference Apple, iPhone 16 specifications,
 *   https://support.apple.com/en-us/121029: `iphone16`.
 * @reference Apple, iPhone 16 Plus specifications,
 *   https://support.apple.com/en-us/121030: `iphone16Plus`.
 * @reference Apple, Apple TV 4K specifications,
 *   https://www.apple.com/apple-tv-4k/specs/: the Siri Remote.
 * @reference Ricoh, GR III specifications,
 *   https://www.ricoh-imaging.co.jp/english/products/gr-3/spec/: `grIII`.
 * @reference Fujifilm, X100VI specifications,
 *   https://fujifilm-dsc.com/en/manual/x100vi/technical_notes/spec/: `x100vi`,
 *   its thickness the thinnest part, 33.2 mm.
 * @reference Apple, iPad specifications,
 *   https://support.apple.com/en-us/111840: both tablets.
 * @reference Motorola, CP200d specification sheet,
 *   https://www.daywireless.com/downloads/motorola/motorola_cp200d_specsheet.pdf:
 *   the radio with each of its four batteries.
 */
export const HANDHELD_DEVICE_MODELS: Readonly<{
  [K in AutoMovieArchetypeDevice.Kind]: Readonly<
    Record<
      AutoMovieArchetypeDevice.IKindModels[K],
      AutoMovieArchetypeDevice.Figures
    >
  >;
}> = {
  phone: {
    iphone16: { width: 0.0716, height: 0.1476, thickness: 0.0078, mass: 0.17 },
    iphone16Plus: {
      width: 0.0778,
      height: 0.1609,
      thickness: 0.0078,
      mass: 0.199,
    },
  },
  remote: {
    siri: { width: 0.035, height: 0.136, thickness: 0.00925, mass: 0.0696 },
  },
  camera: {
    grIII: {
      width: 0.1094,
      height: 0.0619,
      thickness: 0.0265,
      depth: 0.0332,
      mass: 0.257,
    },
    x100vi: {
      width: 0.128,
      height: 0.0748,
      thickness: 0.0332,
      depth: 0.0553,
      mass: 0.521,
    },
  },
  tablet: {
    wifi: { width: 0.1795, height: 0.2486, thickness: 0.007, mass: 0.477 },
    cellular: {
      width: 0.1795,
      height: 0.2486,
      thickness: 0.007,
      mass: 0.481,
    },
  },
  walkieTalkie: {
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
  },
};
