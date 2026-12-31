import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareTurnstilePart } from "../../internal/templates/turnstile/declareTurnstilePart";

/** A fare gate with a rotating tripod or swinging flaps. */
export namespace AutoMovieArchetypeTurnstile {
  /** Gate selection and optional overrides for the reference dimensions. */
  export type IPartParams = Partial<Parameters<typeof declareTurnstilePart>[0]>;

  /** The colors of the cabinets, reader and moving parts. */
  export const COLORS = {
    cabinets: "#b9bec4", plinths: "#3a3e43", lids: "#22252a", reader: "#2f6fb0",
    fittings: "#55595f", arms: "#c9ced3", posts: "#8f959b", leaves: "#d6e6ef",
  } as const;

  /** Metres for lengths and kilograms for mass. */
  export const UNITS = {
    passageWidth: "m", cabinetWidth: "m", cabinetHeight: "m", cabinetLength: "m",
    plinthHeight: "m", lidThickness: "m", cabinetRecess: "m", endRadius: "m",
    readerInset: "m", readerWidth: "m", readerLength: "m", readerHeight: "m",
    armHeight: "m", hubReach: "m", hubDiameter: "m", armLength: "m", armDiameter: "m",
    leafHeight: "m", leafThickness: "m", leafClearance: "m", leafGap: "m",
    postDiameter: "m", bearingHeight: "m", mass: "kg",
  } as const;

  /** Reference measurements for the two gate designs. */
  export type IReference = typeof REFERENCE;
  export const REFERENCE = {
    tripod: {
      passageWidth: 0.55, cabinetWidth: 0.22, cabinetHeight: 1, cabinetLength: 0.9,
      plinthHeight: 0.06, lidThickness: 0.006, cabinetRecess: 0.01, endRadius: 0.08,
      readerInset: 0.03, readerWidth: 0.12, readerLength: 0.15, readerHeight: 0.03,
      armHeight: 0.85, hubReach: 0.055, hubDiameter: 0.09, armLength: 0.42,
      armDiameter: 0.036, mass: 60,
    },
    flap: {
      passageWidth: 0.65, cabinetWidth: 0.25, cabinetHeight: 1.05, cabinetLength: 1.3,
      plinthHeight: 0.06, lidThickness: 0.006, cabinetRecess: 0.01, endRadius: 0.08,
      readerInset: 0.03, readerWidth: 0.12, readerLength: 0.15, readerHeight: 0.03,
      leafHeight: 0.6, leafThickness: 0.012, leafClearance: 0.25, leafGap: 0.02,
      postDiameter: 0.036, bearingHeight: 0.02, mass: 120,
    },
  } as const;

  /** Declare a turnstile as a reusable part. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTurnstilePart(
      { ...params, kind: params.kind ?? "tripod" },
      { colors: COLORS, reference: REFERENCE, units: UNITS },
    );
  }
}
