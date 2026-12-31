import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareSledgehammerPart } from "../../../internal/hand-prop-parts/declareSledgehammerPart";
import { SLEDGEHAMMER_COLORS } from "../../../internal/hand-tool-geometry/SLEDGEHAMMER_COLORS";
import { SLEDGEHAMMER_FORMS } from "../../../internal/hand-tool-geometry/SLEDGEHAMMER_FORMS";
import { SLEDGEHAMMER_UNITS } from "../../../internal/hand-tool-geometry/SLEDGEHAMMER_UNITS";
import { createSledgehammerArchetype } from "../../../internal/hand-tool-geometry/createSledgehammerArchetype";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A sledgehammer, a pickaxe or another tool swung in two hands. */
export namespace AutoMovieArchetypeSledgehammer {
  /**
   * Declares a tool standing on its head at the origin.
   *
   * The handle rises along `+Y` and the head strikes toward `+Z`. A whole mass
   * that leaves the handle lighter than hickory of its volume is reported.
   *
   * @example
   *   // A wooden post maul's long, square head.
   *   const maul = AutoMovieArchetypeSledgehammer.create({
   *     location,
   *     form: { name: "a post maul", head: "block" },
   *     length: 0.95,
   *     head: 0.24,
   *     headWidth: 0.14,
   *     headHeight: 0.14,
   *     headMass: 3.8,
   *     mass: 4.8,
   *   });
   *
   * @param params The kind or the tool's own form with its sizes and masses.
   * @param seed Decides nothing here, since no size is left to draw.
   */
  export function create(
    params: AutoMovieArchetypeSledgehammer.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSledgehammer.Affordance,
    AutoMovieArchetypeSledgehammer.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createSledgehammerArchetype(physical, seed),
      detail,
      FITTING_DETAILS.sledgehammer,
    );
  }

  /**
   * The kinds.
   *
   * - `sledgehammer`: a blunt sledgehammer with a flat face.
   * - `pickaxe`: a pickaxe whose point strikes, with a chisel edge behind.
   */
  export type Kind = "sledgehammer" | "pickaxe";

  /** The head of each kind. */
  export const FORMS: Readonly<Record<Kind, IForm>> = SLEDGEHAMMER_FORMS;

  /** What makes such a tool what it is, whether or not a kind names it. */
  export interface IForm {
    /** What the tool is called. */
    name: string;

    /**
     * What strikes: a `block` with a flat face, or a `pick` whose two arms fall
     * from its eye by `droop` to a point and a chisel edge.
     */
    head: "block" | "pick";
  }

  /**
   * The affordance ids. The tool stands on its head with the handle up `+Y`:
   *
   * - `face`: the striking face at the head's `+Z` end, half the head's length
   *   (`head`) from the handle: a block's flat face at half its height, or a
   *   pick's point, lower by its `droop`. Its `+Y` points out along `+Z` and
   *   its `+X` up.
   * - `grip`: the handle above the head, a bar both hands hold in a two-hand
   *   grip round its `handleDiameter`, the lead hand sliding along it. Its frame
   *   sits on the axis at the handle's middle, with `+X` up the handle and `+Y`
   *   toward `-Z`; any turn about it is the same grasp.
   */
  export type Affordance = "face" | "grip";

  /**
   * The overall length, the head's length, width and height, how far a pick's
   * arms fall from the middle of its eye, how long that eye is, how wide the point
   * and how high both ends are, the handle's thickness, the head's mass and the
   * whole mass.
   */
  export type Dimension =
    | "length"
    | "head"
    | "headWidth"
    | "headHeight"
    | "droop"
    | "eye"
    | "tipWidth"
    | "tipHeight"
    | "handleDiameter"
    | "headMass"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `head`: the head.
   * - `handle`: the handle.
   */
  export type Colored = "head" | "handle";

  /** The authored colors of a striking tool whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SLEDGEHAMMER_COLORS;

  /** Source location, kind, optional scene id and required dimensions. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (ISledgehammerParams | IPickaxeParams | IFormedParams);

  /**
   * A tool by its own form. Its author states every size of the head; the
   * handle's thickness is 0.036 metres and a pick's droop 0.42 of its height when
   * absent.
   */
  export interface IFormedParams
    extends
      Record<
        | "length"
        | "head"
        | "headWidth"
        | "headHeight"
        | "headMass"
        | "mass",
        number
      >,
      Partial<
        Record<"droop" | "eye" | "tipWidth" | "tipHeight" | "handleDiameter", number>
      > {
    /** Never present: the form is stated instead. */
    kind?: never;

    /** The tool's head and name. */
    form: IForm;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Scene subject id; `striking-tool` when absent. */
    id?: string;
  }

  /** Sizes both kinds take where the author states none, metres, and their colors. */
  export interface IBuild {
    /** Width of the head across the handle; 0.08, or 0.04 on a pickaxe. */
    headWidth?: number;

    /** Height of the head along the handle; 0.08. */
    headHeight?: number;

    /** Thickness of the round handle; 0.036. */
    handleDiameter?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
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

    /** Never present: the kind states the form. */
    form?: never;
  }

  /** Pickaxe parameters. */
  export interface IPickaxeParams
    extends IBuild, Record<"length" | "headMass" | "mass", number> {
    /** Length of the pick from its point to its chisel edge; 0.56. */
    head?: number;

    /** How far both arms fall from the middle of the eye; 0.42 of its height. */
    droop?: number;

    /** Length of the eye that a pick keeps thick; 0.12 of the head. */
    eye?: number;

    /** Width of a pick's point; 0.25 of the head's. */
    tipWidth?: number;

    /** Height of both ends of a pick; 0.1 of the head's. */
    tipHeight?: number;

    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Scene subject id. */
    id?: string;

    /** Selects the pickaxe head. */
    kind: "pickaxe";

    /** Never present: the kind states the form. */
    form?: never;
  }

  /** Units of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SLEDGEHAMMER_UNITS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      sledgehammer: true,
      pickaxe: true,
    }),
  } as const;

  /**
   * Reference specimen measurements for each striking tool kind, for display
   * and for callers without a measured tool.
   */
  export const REFERENCE: Readonly<{
    sledgehammer: Readonly<
      Record<"length" | "head" | "headMass" | "mass", number>
    >;
    pickaxe: Readonly<Record<"length" | "headMass" | "mass", number>>;
  }> = {
    sledgehammer: { length: 0.9, head: 0.2, headMass: 4.5, mass: 5.5 },
    pickaxe: { length: 0.9, headMass: 3.5, mass: 4.5 },
  };

  /** A size of a part in metres or kilograms, or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What a two-handed striking tool is made of as a part. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** Which kind; `sledgehammer` when absent. */
    readonly kind?: Kind;

    /** Custom head form replacing {@link FORMS}. */
    readonly form?: Readonly<IForm>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Total mass of the tool, kilograms. */
    readonly kg?: number;
  }

  /**
   * Declare a sledgehammer or pickaxe standing on its head at the origin with `face` and `grip`.
   *
   * @param params The kind and what differs from its reference sizes.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSledgehammerPart(params, REFERENCE);
  }
}
