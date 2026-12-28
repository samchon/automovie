import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../internal/fixture-detail/FIXTURE_DETAILS";
import { LOAD_BANDS } from "../../internal/furniture-geometry/LOAD_BANDS";
import { LOAD_CRATE_BUILD } from "../../internal/furniture-geometry/LOAD_CRATE_BUILD";
import { LOAD_UNITS } from "../../internal/furniture-geometry/LOAD_UNITS";
import { createLoadArchetype } from "../../internal/furniture-geometry/createLoadArchetype";
import { declareLoadPart } from "../../internal/part-templates/furniture/declareLoadPart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/**
 * Constructs an open crate or a filled sack with paired end grips and a stacking
 * surface.
 */
export namespace AutoMovieArchetypeLoad {
  /**
   * Build a floor-standing rectangular load with its length along X.
   *
   * A crate is open above, and its grip frames lie at the upper edge of a hole
   * through each short end. What it holds lies on its floor, undrawn. Sack grip
   * frames use half height. `top` is the crate's lip or the sack's upper face.
   *
   * @param params Kind, optional scene ID, measured box, mass and a crate's
   *   contents.
   * @param seed Optional stream identifier for this declaration.
   * @returns A load declaration with a separate payload.
   */
  export function create(
    params: AutoMovieArchetypeLoad.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLoad.Affordance,
    AutoMovieArchetypeLoad.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createLoadArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.load,
    );
  }

  /**
   * The kinds of load, each with its own geometry, grip height and mass rule:
   *
   * - `crate`: a rigid crate.
   * - `sack`: a filled sack.
   */
  export type Kind = "crate" | "sack";

  /** Load kinds accepted by `create`. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    crate: true,
    sack: true,
  });

  /**
   * `leftGrip` and `rightGrip` are the `+X` and `-X` end grips. `top` covers the
   * rectangular upper face.
   */
  export type Affordance = "leftGrip" | "rightGrip" | "top";

  /**
   * Length along X, height along Y and depth along Z in metres. `mass` is the
   * base crate or whole sack mass and `load` the contents, both in kilograms.
   */
  export type Dimension = "length" | "height" | "depth" | "mass" | "load";

  /** Metres for model extents and kilograms for the two masses. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LOAD_UNITS;

  /** A crate states its contents, and a sack is weighed filled. */
  export type IParams = ICrateParams | ISackParams;

  /** A crate, its tare and what it holds. */
  export interface ICrateParams extends ISharedParams {
    /** Selects the crate. */
    kind: "crate";

    /**
     * Mass of the contents in kilograms, zero for an empty crate.
     *
     * @minimum 0
     */
    load: number;

    /** Sizes in place of those of `CRATE_BUILD`. */
    build?: Partial<ICrateBuild>;

    /** Color of its boards, as `#rrggbb`; an authored one when absent. */
    color?: string;
  }

  /** What a crate is made of, metres unless stated. */
  export interface ICrateBuild {
    /** Thickness of the floor, sides and ends. */
    wall: number;

    /** The hole through each end, its upper edge `drop` under the crate's lip. */
    hole: { width: number; height: number; drop: number };
  }

  /** The stock crate. The sizes are estimates that an author can state over. */
  export const CRATE_BUILD: Readonly<ICrateBuild> = LOAD_CRATE_BUILD;

  /** A filled sack, whose `mass` includes its contents. */
  export interface ISackParams extends ISharedParams {
    /** Selects the sack. */
    kind: "sack";

    /** Only zero is admitted: the contents are already in `mass`. */
    load?: number;

    /** Radius of the sack's four long edges, metres; an estimated 0.04 when absent. */
    edge?: number;

    /** Colour of the cloth, as `#rrggbb`; an authored one when absent. */
    color?: string;

    /** How deep an indenter sank into the filled sack. Without it nothing sinks in. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /**
     * How far its middle hangs below its two held ends at the most, metres. The channel
     * `sackSag` then goes from 0 to it. Without it the sack stays straight.
     */
    sag?: number;
  }

  /** Where the load is declared, its measured box and its own mass. */
  interface ISharedParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    length: number;
    height: number;
    depth: number;
    mass: number;

    /** Scene object ID, defaulting to `load`. */
    id?: string;
  }

  /** The bands by kind, empty since the author measures every dimension. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = LOAD_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    crate: { length: 0.6, depth: 0.4, height: 0.28, mass: 2.5, load: 0 },
    sack: { length: 0.413, depth: 0.41, height: 0.15, mass: 25 },
  } as const;

  /** What a load part is made to: any size over that of its kind in {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<"length" | "height" | "depth", IAutoMovieModelDeclaration.IBind<number, string>>
      >
    > {
    /** Default `crate`. */
    readonly kind?: Kind;

    /** Mass of the empty crate or of the filled sack, kilograms. */
    readonly mass?: number;

    /** Mass of what lies in a crate, kilograms, beside that of the crate. Default 0. */
    readonly load?: number;

    /** What of a crate differs from {@link CRATE_BUILD}. */
    readonly build?: Readonly<Partial<ICrateBuild>>;

    /** Radius of the four long edges of a sack, metres. Default 0.04. */
    readonly edge?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** How deep an indenter sank into a filled sack. Without it nothing sinks in. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a crate or a sack as a part whose ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareLoadPart(params);
  }
}
