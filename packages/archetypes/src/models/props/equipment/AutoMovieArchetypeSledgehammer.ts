import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { SLEDGEHAMMER_UNITS } from "../../../internal/hand-tool-geometry/SLEDGEHAMMER_UNITS";
import { createSledgehammerArchetype } from "../../../internal/hand-tool-geometry/createSledgehammerArchetype";

/** A sledgehammer or a pickaxe, swung in two hands. */
export namespace AutoMovieArchetypeSledgehammer {
  /**
   * Declares a tool standing on its head at the origin.
   *
   * The handle rises along `+Y` and the head strikes toward `+Z`. A whole mass
   * that leaves the handle lighter than hickory of its volume is refused.
   *
   * @param params The kind with its sizes and masses, all of which the author
   *   states.
   * @param seed Decides nothing here, since no size is left to draw.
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

  /**
   * The kinds.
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

    /** Selects the blunt head. */
    kind: "sledgehammer";
  }

  /** Pickaxe parameters; its pick head is 56 cm long. */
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
