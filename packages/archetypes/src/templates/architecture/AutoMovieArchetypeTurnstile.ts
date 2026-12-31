import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareTurnstilePart } from "../../internal/templates/turnstile/declareTurnstilePart";
import { TURNSTILE_CONSTANTS } from "../../internal/templates/turnstile/TURNSTILE_CONSTANTS";

/** A fare gate with a rotating tripod or swinging flaps. */
export namespace AutoMovieArchetypeTurnstile {
  /** Gate selection and optional overrides for the reference dimensions. */
  export type IPartParams = Partial<NonNullable<Parameters<typeof declareTurnstilePart>[0]>>;

  /** The colors of the cabinets, reader and moving parts. */
  export const COLORS = TURNSTILE_CONSTANTS.colors;

  /** Metres for lengths and kilograms for mass. */
  export const UNITS = TURNSTILE_CONSTANTS.units;

  /** Reference measurements for the two gate designs. */
  export type IReference = typeof REFERENCE;
  export const REFERENCE = TURNSTILE_CONSTANTS.reference;

  /** Declare a turnstile as a reusable part. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTurnstilePart(params);
  }
}
