import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createCelloArchetype } from "../../internal/cello/createCelloArchetype";
import { CELLO_UNITS } from "../../internal/cello/CELLO_UNITS";

/** Declares the seated cello and its bow. */
export namespace AutoMovieArchetypeCello {
  /**
   * Declare a cello standing on its endpin, belly toward `+Z`, or a bow lying
   * along `X`.
   *
   * @param params Source location, optional scene ID, the kind and every
   *   dimension of that kind.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createCelloArchetype(params, seed);
  }

  /** The cello or its bow. */
  export type Kind = "cello" | "bow";

  /**
   * - Cello: `endpin`, the knee contacts `upperBoutLeft` and `upperBoutRight`,
   *   `chestContact`, `neck`, `fingerboard`, `bridge` and `string1` (the highest)
   *   to `string4`.
   * - Bow: `grip`, `hair`, `tip`, and the ends of the hair's ribbon, `hairFrog`
   *   and `hairTip`, facing out of the hair with `+X` from frog to tip.
   */
  export type Affordance =
    | "endpin"
    | "upperBoutLeft"
    | "upperBoutRight"
    | "chestContact"
    | "neck"
    | "fingerboard"
    | "bridge"
    | "string1"
    | "string2"
    | "string3"
    | "string4"
    | "grip"
    | "hair"
    | "hairFrog"
    | "hairTip"
    | "tip";

  /** Sizes in metres and the mass in kilograms. */
  export type Dimension =
    | "bodyLength"
    | "lowerBout"
    | "waist"
    | "upperBout"
    | "bodyDepth"
    | "neckLength"
    | "neckWidth"
    | "endpinLength"
    | "bridgeHeight"
    | "stringSpacing"
    | "length"
    | "stickDiameter"
    | "hairDrop"
    | "frogLength"
    | "mass";

  /** Source location, optional scene ID, the kind and its dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CELLO_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { cello: {}, bow: {} };

  /** One authored size of each kind, in metres and kilograms; not measured. */
  export const REFERENCE = {
    cello: {
      bodyLength: 0.755,
      lowerBout: 0.44,
      waist: 0.23,
      upperBout: 0.34,
      bodyDepth: 0.12,
      neckLength: 0.29,
      neckWidth: 0.045,
      endpinLength: 0.3,
      bridgeHeight: 0.09,
      stringSpacing: 0.012,
      mass: 4,
    },
    bow: {
      length: 0.71,
      stickDiameter: 0.009,
      hairDrop: 0.02,
      frogLength: 0.055,
      mass: 0.08,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;
}
