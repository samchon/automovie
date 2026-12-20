import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SLEDGEHAMMER_UNITS } from "../../../internal/hand-tool-geometry/SLEDGEHAMMER_UNITS";
import { createSledgehammerArchetype } from "../../../internal/hand-tool-geometry/createSledgehammerArchetype";

/** Constructs the sledgehammer archetype from its recipe. */
export namespace AutoMovieArchetypeSledgehammer {
  /**
   * A sledgehammer or a pickaxe: a heavy head on a long handle, swung in two
   * hands. As the forest axe's, its head lies at the origin with the handle up
   * `+Y`; `face` is the striking face toward `+Z` (a pick's point), and `shaft`
   * the handle the two hands hold, the lead hand sliding along it.
   *
   * @param params Scene identity, the kind and dimensions within their bands.
   * @param seed Draws free dimensions within their bands.
   * @returns The admitted model or findings about the authored inputs.
   */
  export function create(
    params: AutoMovieArchetypeSledgehammer.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSledgehammer.Affordance,
    AutoMovieArchetypeSledgehammer.Dimension
  > {
    return createSledgehammerArchetype(params, seed);
  }

  /* The sledgehammer's kinds, dimensions and contacts. */
  /**
   * The kinds:
   *
   * - `sledgehammer`: a blunt sledgehammer with a flat face.
   * - `pickaxe`: a pickaxe whose point strikes.
   */
  export type Kind = "sledgehammer" | "pickaxe";

  /**
   * The affordance ids. The tool stands on its head with the handle up `+Y`:
   *
   * - `face`: the striking face at the head's `+Z` end, 4 cm up: a sledgehammer's
   *   flat face, 8 cm across, half the head's length (`head`) from the handle,
   *   or a pickaxe's point, 2 cm across, 0.28 m out. Its `+Y` points out along
   *   `+Z` and its `+X` up.
   * - `shaft`: the handle above the 8 cm head, a bar both hands hold in a
   *   two-hand grip round its 36 mm, the lead hand sliding along it. Its frame
   *   sits on the axis at the handle's middle, with `+X` up the handle and `+Y`
   *   toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "shaft";

  /** The overall length, the head's length, the head's mass and the whole mass. */
  export type Dimension = "length" | "head" | "headMass" | "mass";

  /** Source location, kind, optional scene id and required dimensions. */
  export type IParams = ISledgehammerParams | IPickaxeParams;

  /** Sledgehammer parameters with explicit head length. */
  export interface ISledgehammerParams extends Record<Dimension, number> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Scene subject id. */
    id?: string;

    /** Defaults to `sledgehammer`. */
    kind?: "sledgehammer";
  }

  /** Pickaxe parameters (fixed 56 cm pick head). */
  export interface IPickaxeParams
    extends Record<Exclude<Dimension, "head">, number> {
    /** Where the production declares this model. */
    readonly location: IAutoMovieCompilerLocation;

    /** Scene subject id. */
    id?: string;

    /** Selects the pickaxe head. */
    kind: "pickaxe";
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SLEDGEHAMMER_UNITS;
}
