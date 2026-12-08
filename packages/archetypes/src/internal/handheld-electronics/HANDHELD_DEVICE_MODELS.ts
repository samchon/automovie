import type { HandheldDeviceFigures } from "./HandheldDeviceFigures";
import type { HandheldDeviceKind } from "./HandheldDeviceKind";
import type { IHandheldDeviceKindModels } from "./IHandheldDeviceKindModels";

/**
 * Dimension and mass rows for Ricoh GR III, Fujifilm X100VI, Apple iPad and
 * Motorola CP200d. Each kind's first row is its seedless model.
 *
 * @see https://www.ricoh-imaging.co.jp/english/products/gr-3/spec/
 * @see https://fujifilm-dsc.com/en/manual/x100vi/technical_notes/spec/
 * @see https://support.apple.com/en-us/111840
 * @see https://www.daywireless.com/downloads/motorola/motorola_cp200d_specsheet.pdf
 */
export const HANDHELD_DEVICE_MODELS: Readonly<{
  [K in HandheldDeviceKind]?: Readonly<Record<IHandheldDeviceKindModels[K], HandheldDeviceFigures>>;
}> = {
  camera: {
    grIII: { width: 0.1094, height: 0.0619, thickness: 0.0332, mass: 0.257 },
    x100vi: { width: 0.128, height: 0.0748, thickness: 0.0553, mass: 0.471 },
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
