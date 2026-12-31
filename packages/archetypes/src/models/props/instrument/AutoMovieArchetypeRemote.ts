import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareRemotePart } from "../../../internal/device-forms/declareRemotePart";
import { HANDHELD_DEVICE_UNITS } from "../../../internal/handheld-electronics/HANDHELD_DEVICE_UNITS";
import { REMOTE_BUILD } from "../../../internal/handheld-electronics/REMOTE_BUILD";
import { REMOTE_COLORS } from "../../../internal/handheld-electronics/REMOTE_COLORS";
import { REMOTE_MODELS } from "../../../internal/handheld-electronics/REMOTE_MODELS";
import { createRemoteArchetype } from "../../../internal/handheld-electronics/createRemoteArchetype";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";

/** Constructs an upright remote with two grasp frames and front keys that press. */
export namespace AutoMovieArchetypeRemote {
  /**
   * Build the remote upright on its bottom edge, facing model `+Z`.
   *
   * @param params Source, optional scene id, a catalogue selection or the
   *   author's own sizes, and the build.
   * @param seed Draw a complete row when the selection is open.
   * @returns An upright device declaration.
   */
  export function create(
    params: AutoMovieArchetypeRemote.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRemote.Affordance,
    AutoMovieArchetypeRemote.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createRemoteArchetype(physical, seed),
      detail,
      FITTING_DETAILS.remote,
    );
  }

  /**
   * An upright remote as a composable part, at the sizes and the mass of a catalogue model
   * where the author states no other.
   *
   * Every key is a control and a site of its own, by the names of {@link Affordance}. It
   * stands out by its stroke and goes down flush. A remote of the author's own sizes weighs by
   * its matter unless `kg` states its mass.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRemotePart(params, MODELS, { ...BUILD, ...params.build });
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from a catalogue model and from {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The catalogue model; `siri` when absent. */
    readonly model?: Model;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole remote, kilograms. */
    readonly kg?: number;
  }

  /* The parameters and affordance identifiers of {@link AutoMovieArchetypeRemote}. */
  /**
   * Height, width and case thickness in metres and whole remote mass in
   * kilograms.
   */
  export type Dimension = "height" | "mass" | "thickness" | "width";

  /**
   * - `grip`: the power grip on the back over the lower part.
   * - `pinch`: the lateral pinch across the case near the bottom.
   * - `button`: the large front button, pressed in along `-Z`.
   * - `key0`, `key1` and on: the smaller keys under it, row by row from the top,
   *   each from `-X` to `+X`, pressed like `button`.
   */
  export type Affordance =
    | "button"
    | "buttonPush"
    | "grip"
    | "pinch"
    | `key${number}`
    | `keyPush${number}`;

  /** Apple's Siri Remote. */
  export type Model = keyof typeof REMOTE_MODELS;

  /** A maker's remote or one of the author's own sizes. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (IPublishedParams | ISpecimenParams);

  /** Select a measured row and optionally constrain its dimensions. */
  export interface IPublishedParams
    extends ICommonParams, Partial<Record<Dimension, number>> {
    sizes?: "published";
    model?: Model;
  }

  /** A remote of the author's own sizes. */
  export interface ISpecimenParams
    extends ICommonParams, Record<Dimension, number> {
    sizes: "specimen";
  }

  /** What every remote takes. */
  export interface ICommonParams {
    location?: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `device`. */
    id?: string;

    /** How it is made; what is absent is as in {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How a remote is made. Heights are measured up from its bottom edge. */
  export interface IBuild {
    /** The front plate the keys stand in, of the thickness. */
    face: number;

    /** Radius of the case's corners, of the width. */
    corner: number;

    /** The stroke of every key, of the thickness. */
    travel: number;

    /** Room for a key behind it, in strokes, at least one. */
    room: number;

    /** A key's diameter, of its opening's. */
    cap: number;

    /** The large button: its middle's height, and its diameter of the width. */
    button: { y: number; diameter: number };

    /**
     * The smaller keys: how many, the height of the top row, and, of the width,
     * the steps between two columns and between two rows and their diameter. A key
     * that runs into its neighbour is reported.
     */
    keys: {
      columns: number;
      rows: number;
      y: number;
      across: number;
      down: number;
      diameter: number;
    };

    /** How a hand holds it. */
    hold: AutoMovieArchetypePhone.IHold;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = REMOTE_BUILD;

  /** What has a colour of its own. */
  export type Colored = "case" | "face" | "button" | "key";

  /** The authored colours of a remote whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = REMOTE_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = HANDHELD_DEVICE_UNITS;

  /** Each model's sizes and mass as its maker states them, taken whole. */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = REMOTE_MODELS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { model: kindsOf<Model>(MODELS) } as const;
}
