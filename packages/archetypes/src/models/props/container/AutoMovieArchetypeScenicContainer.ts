import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { SCENIC_CONTAINER_BANDS } from "../../../internal/container-geometry/SCENIC_CONTAINER_BANDS";
import { SCENIC_CONTAINER_UNITS } from "../../../internal/container-geometry/SCENIC_CONTAINER_UNITS";
import { createScenicContainer } from "../../../internal/container-geometry/createScenicContainer";
import { AutoMovieArchetypeCargoPod } from "./AutoMovieArchetypeCargoPod";
import { AutoMovieArchetypeMoldedCrate } from "./AutoMovieArchetypeMoldedCrate";
import { AutoMovieArchetypePlankCoffer } from "./AutoMovieArchetypePlankCoffer";
import { AutoMovieArchetypeScenicBasket } from "./AutoMovieArchetypeScenicBasket";

/**
 * Replays the saved scenic container shapes and their supported placement
 * sites.
 */
export namespace AutoMovieArchetypeScenicContainer {
  /**
   * Build the scenic container selected by a saved recipe.
   *
   * The named CargoPod factory also supplies a bottom mounting socket, which the
   * saved cargo pod lacks.
   *
   * @param params Saved kind, optional scene ID, sizes and build of that form.
   *   The default ID is `scenicContainer`.
   * @param seed Explicit seed for any sourced ranges.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeScenicContainer.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeScenicContainer.Affordance,
    AutoMovieArchetypeScenicContainer.Dimension
  > {
    return createScenicContainer(params, seed);
  }

  /** The current named factory signatures associated with saved selectors. */
  export interface IProducers {
    /** The basket producer used with `kind: "coilBasket"`. */
    coilBasket: (
      params: AutoMovieArchetypeScenicBasket.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeScenicBasket.Affordance,
      AutoMovieArchetypeScenicBasket.Dimension
    >;

    /** The basket producer used with `kind: "woodenFishBasket"`. */
    woodenFishBasket: (
      params: AutoMovieArchetypeScenicBasket.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeScenicBasket.Affordance,
      AutoMovieArchetypeScenicBasket.Dimension
    >;

    /** The plank coffer producer, whose hinged lid carries a footprint. */
    plankCoffer: (
      params: AutoMovieArchetypePlankCoffer.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypePlankCoffer.Affordance,
      AutoMovieArchetypePlankCoffer.Dimension
    >;

    /** The open ribbed crate producer with a supported inner floor. */
    moldedCrate: (
      params: AutoMovieArchetypeMoldedCrate.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeMoldedCrate.Affordance,
      AutoMovieArchetypeMoldedCrate.Dimension
    >;

    /** The named cargo pod producer that includes the lower mount. */
    cargoPod: (
      params: AutoMovieArchetypeCargoPod.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCargoPod.Affordance,
      AutoMovieArchetypeCargoPod.Dimension
    >;
  }

  /**
   * The named factory lookup used for authoring, including
   * the mounted cargo pod.
   */
  export const PRODUCERS: Readonly<IProducers> = {
    get coilBasket(): IProducers["coilBasket"] {
      return AutoMovieArchetypeScenicBasket.create;
    },
    get woodenFishBasket(): IProducers["woodenFishBasket"] {
      return AutoMovieArchetypeScenicBasket.create;
    },
    get plankCoffer(): IProducers["plankCoffer"] {
      return AutoMovieArchetypePlankCoffer.create;
    },
    get moldedCrate(): IProducers["moldedCrate"] {
      return AutoMovieArchetypeMoldedCrate.create;
    },
    get cargoPod(): IProducers["cargoPod"] {
      return AutoMovieArchetypeCargoPod.create;
    },
  };

  /**
   * The kinds, from ancient to fictional future:
   *
   * - `coilBasket`: a coiled basket.
   * - `woodenFishBasket`: a wooden fish basket.
   * - `plankCoffer`: a plank coffer.
   * - `moldedCrate`: a molded crate.
   * - `cargoPod`: a fictional cargo pod.
   */
  export type Kind =
    | "coilBasket"
    | "woodenFishBasket"
    | "plankCoffer"
    | "moldedCrate"
    | "cargoPod";

  /** The five accepted selectors. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    coilBasket: true,
    woodenFishBasket: true,
    plankCoffer: true,
    moldedCrate: true,
    cargoPod: true,
  });

  /**
   * Supported `top` on a lid or cap and supported `inside` on the floor of the
   * hollow. `lidGrip` is the hold of a lid and `grip` that of the pod's hatch.
   * The joint `lid` turns the coffer's lid or raises the coil basket's, and `hatch`
   * turns the pod's hatch. An open form has `inside` alone. A coil basket declared in pieces
   * has `edge` on its mouth and `seat` under its lid.
   */
  export type Affordance =
    | "top"
    | "inside"
    | "lidGrip"
    | "lid"
    | "grip"
    | "hatch"
    | "edge"
    | "seat";

  /**
   * Exterior width along X, depth along Z and height along Y in metres, and
   * mass in kilograms.
   */
  export type Dimension = "width" | "depth" | "height" | "mass";

  /** Physical units shared by every scenic container. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SCENIC_CONTAINER_UNITS;

  /** Scene ID and outside sizes and mass, common to every form. */
  export interface IBase extends Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `scenicContainer`. */
    id?: string;
  }

  /** A saved shape by its `kind`, with the inputs of the family that makes it. */
  export type IParams =
    | AutoMovieArchetypeScenicBasket.IParams
    | (AutoMovieArchetypePlankCoffer.IParams & { kind: "plankCoffer" })
    | (Omit<AutoMovieArchetypeMoldedCrate.IParams, "handHolds"> & {
        kind: "moldedCrate";
      })
    | (AutoMovieArchetypeCargoPod.IParams & { kind: "cargoPod" });

  /** Measured ranges by shape. Supply dimensions without a measurement. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = SCENIC_CONTAINER_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
