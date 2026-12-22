import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { ACCESSORY_UNITS } from "../../../internal/accessory-wearable/ACCESSORY_UNITS";
import { createBelt } from "../../../internal/accessory-wearable/createBelt";
import { createSock } from "../../../internal/accessory-wearable/createSock";

/**
 * Declares a sock and a belt. An everyday glove is
 * `AutoMovieArchetypeDressGlove`, a necktie `AutoMovieArchetypeNecktie` and a
 * scarf `AutoMovieArchetypeScarf`.
 */
export namespace AutoMovieArchetypeAccessoryWearable {
  /**
   * Declare a sock standing on its sole, or a belt lying flat along X.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeAccessoryWearable.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeAccessoryWearable.Affordance,
    AutoMovieArchetypeAccessoryWearable.Dimension
  > {
    return params.kind === "sock"
      ? createSock(params, seed)
      : createBelt(params, seed);
  }

  /** The two accessories. */
  export type Kind = "sock" | "belt";

  /**
   * Places:
   *
   * - `cuffLeft`, `cuffRight`, `opening`, `heel`, `toe`: the sock's mouth, its
   *   two sides and its sole ends.
   * - `buckle`, `pin`, `tongueTip`, `strapLoops`, `waistWear`: the belt's ends,
   *   keeper and middle.
   */
  export type Affordance =
    | "cuffLeft"
    | "cuffRight"
    | "opening"
    | "heel"
    | "toe"
    | "buckle"
    | "pin"
    | "tongueTip"
    | "strapLoops"
    | "waistWear";

  /** A sock's dimensions, metres except `mass` in kilograms. */
  export type SockDimension =
    | "footLength"
    | "legLength"
    | "ankleDiameter"
    | "thickness"
    | "mass";

  /** A belt's dimensions, metres except `mass` in kilograms. */
  export type BeltDimension =
    | "length"
    | "width"
    | "buckleWidth"
    | "thickness"
    | "mass";

  /** Every measurement of either kind. */
  export type Dimension = SockDimension | BeltDimension;

  interface IBase {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to the kind's name. */
    id?: string;
  }

  /** The sock's parameters. */
  export interface ISockParams extends IBase, Record<SockDimension, number> {
    /** Selects the sock. */
    kind: "sock";
  }

  /** The belt's parameters. */
  export interface IBeltParams extends IBase, Record<BeltDimension, number> {
    /** Selects the belt. */
    kind: "belt";
  }

  /** Parameters of either kind. */
  export type IParams = ISockParams | IBeltParams;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    ACCESSORY_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { sock: {}, belt: {} };

  /**
   * One authored layout of each kind, for display and for callers without a
   * measured specimen. No product was measured for it.
   */
  export const REFERENCE: {
    readonly sock: Omit<ISockParams, "kind" | "location" | "id">;
    readonly belt: Omit<IBeltParams, "kind" | "location" | "id">;
  } = {
    sock: {
      footLength: 0.25,
      legLength: 0.18,
      ankleDiameter: 0.08,
      thickness: 0.003,
      mass: 0.05,
    },
    belt: {
      length: 1,
      width: 0.035,
      buckleWidth: 0.05,
      thickness: 0.004,
      mass: 0.15,
    },
  };
}
