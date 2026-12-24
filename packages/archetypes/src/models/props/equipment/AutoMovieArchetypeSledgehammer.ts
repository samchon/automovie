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
   * that leaves the handle lighter than hickory of its volume is reported.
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
   * - `pickaxe`: a pickaxe whose point strikes, with a chisel edge behind.
   */
  export type Kind = "sledgehammer" | "pickaxe";

  /**
   * The affordance ids. The tool stands on its head with the handle up `+Y`:
   *
   * - `face`: the striking face at the head's `+Z` end, half the head's length
   *   (`head`) from the handle: a sledgehammer's flat face at half its height, or
   *   a pickaxe's point, lower by its `droop`. Its `+Y` points out along `+Z` and
   *   its `+X` up.
   * - `shaft`: the handle above the head, a bar both hands hold in a two-hand
   *   grip round its `handleDiameter`, the lead hand sliding along it. Its frame
   *   sits on the axis at the handle's middle, with `+X` up the handle and `+Y`
   *   toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "shaft";

  /**
   * The overall length, the head's length, width and height, how far a pick's
   * arms fall from the middle of its eye, the handle's thickness, the head's mass
   * and the whole mass.
   */
  export type Dimension =
    | "length"
    | "head"
    | "headWidth"
    | "headHeight"
    | "droop"
    | "handleDiameter"
    | "headMass"
    | "mass";

  /** Source location, kind, optional scene id and required dimensions. */
  export type IParams = ISledgehammerParams | IPickaxeParams;

  /** Sizes both kinds take where the author states none, metres. */
  export interface IBuild {
    /** Width of the head across the handle; 0.08, or 0.04 on a pickaxe. */
    headWidth?: number;

    /** Height of the head along the handle; 0.08. */
    headHeight?: number;

    /** Thickness of the round handle; 0.036. */
    handleDiameter?: number;
  }

  /** Sledgehammer parameters with explicit head length. */
  export interface ISledgehammerParams
    extends IBuild, Record<"length" | "head" | "headMass" | "mass", number> {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Scene subject id. */
    id?: string;

    /** Selects the blunt head. */
    kind: "sledgehammer";
  }

  /** Pickaxe parameters. */
  export interface IPickaxeParams
    extends IBuild, Record<"length" | "headMass" | "mass", number> {
    /** Length of the pick from its point to its chisel edge; 0.56. */
    head?: number;

    /** How far both arms fall from the middle of the eye; 0.42 of its height. */
    droop?: number;

    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Scene subject id. */
    id?: string;

    /** Selects the pickaxe head. */
    kind: "pickaxe";
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SLEDGEHAMMER_UNITS;
}
