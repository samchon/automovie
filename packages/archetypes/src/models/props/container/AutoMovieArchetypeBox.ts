import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { BOX_BUILD } from "../../../internal/container-geometry/BOX_BUILD";
import { BOX_COLORS } from "../../../internal/container-geometry/BOX_COLORS";
import { BOX_UNITS } from "../../../internal/container-geometry/BOX_UNITS";
import { createBoxArchetype } from "../../../internal/container-geometry/createBoxArchetype";
import { declareBoxPart } from "../../../internal/container-parts/declareBoxPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A cardboard carton carried by its sides. */
export namespace AutoMovieArchetypeBox {
  /**
   * Build a cardboard carton with two side contacts and a stacking face.
   * Use `detail: "high"` to shape each fold and round the flap corners.
   *
   * The box's width is along +X and its bottom is at y = 0. With `sideHandles:
   * true`, two round bars run along the depth at half height, with mounts that
   * join them to the carton. The `leftGrip` and `rightGrip` affordances sit at the bar
   * centres. The default places those affordances on the carton walls. The
   * carton is hollow and taped shut unless `flaps` open it.
   *
   * @param params Load, fixed dimensions, and whether to add round side handles.
   * @param seed Optional stream identity for a surrounding composition.
   * @returns The carton declaration, including the contents in the carried mass.
   */
  export function create(
    params: AutoMovieArchetypeBox.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBox.Affordance,
    AutoMovieArchetypeBox.Dimension
  > {
    return createBoxArchetype(params, seed);
  }

  /**
   * An estimated payload rating, kilograms, for the `rating` of a carton whose
   * maker gives none.
   */
  export const LOAD: number = 25;

  /**
   * The affordance ids:
   *
   * - `leftGrip`, `rightGrip`: the +X and -X side walls or the centres of the optional
   *   round handles, at half height.
   * - `top`: the upper face, on which another object rests.
   * - `face`: the `+Z` face, pushed or leaned on.
   *
   * With `flaps`, also:
   *
   * - `frontFlap`, `backFlap`, `leftFlap`, `rightFlap`: the top flaps' hinges,
   *   each opening 180 degrees; the front and back flaps lie over the side ones.
   * - `frontFlapEdge`, `backFlapEdge`, `leftFlapEdge`, `rightFlapEdge`: a pinch
   *   on each flap's free edge.
   * - `seamLine`: the taped seam along the top where the front and back flaps
   *   meet, from `-X` to `+X`.
   */
  export type Affordance =
    | "leftGrip"
    | "rightGrip"
    | "top"
    | "face"
    | "frontFlap"
    | "backFlap"
    | "leftFlap"
    | "rightFlap"
    | "frontFlapEdge"
    | "backFlapEdge"
    | "leftFlapEdge"
    | "rightFlapEdge"
    | "seamLine";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`, `depth`: along `+X`, `+Y` and `+Z`.
   * - `mass`: the empty carton, kilograms.
   * - `load`: the contents, kilograms, filling a carton that is taped shut and
   *   lying on the floor of one with flaps.
   * - `rating`: the most the carton may hold, kilograms.
   * - `board`: the board's thickness.
   * - `minorReach`: with flaps, how far the side ones reach over the top.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "mass"
    | "load"
    | "rating"
    | "board"
    | "minorReach";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BOX_UNITS;

  /** The top flaps of an openable carton, metres. */
  export interface IFlaps {
    /** Thickness of the corrugated board. */
    board: number;

    /** Reach of each side flap over the top from its wall. */
    minorReach: number;
  }

  /** How a carton is made, metres. */
  export interface IBuild {
    /** Thickness of the corrugated board; {@link IFlaps.board} wins over it. */
    board: number;

    /** The round bar and mounts of each side that `sideHandles` adds. */
    bar: IBar;
  }

  /** A side handle, metres. */
  export interface IBar {
    /** Radius of the bar. */
    radius: number;

    /** Its length between the mounts. */
    length: number;

    /** Distance of its axis from the wall. */
    stand: number;

    /** Radius of each mount. */
    mount: number;
  }

  /** The build of a carton whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = BOX_BUILD;

  /** What has a color of its own: the `board`, the `flaps` and the side `bars` with their mounts. */
  export type Colored = "board" | "flaps" | "bars";

  /** The colors where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = BOX_COLORS;

  /** Box dimensions, load and the optional supported side handles. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions, Record<
    "width" | "height" | "depth" | "mass",
    number
  > {
    location?: IAutoMovieCompilerLocation;

    /**
     * Adds the four hinged top flaps, which close the top at the carton's height.
     * Absent, a board closes the top and nothing opens it.
     */
    flaps?: IFlaps;
    /** Scene model id. Uses `box` when omitted. */
    id?: string;

    /**
     * Added contents, kilograms. Absent, the carton is empty and publishes no
     * load.
     */
    load?: number;

    /**
     * The payload the carton's maker rates it for, kilograms. A heavier `load` is
     * reported. Absent, nothing limits the load.
     */
    rating?: number;

    /**
     * Add a round handle of {@link IBuild.bar} supported by two mounts on each
     * side. The default is false and preserves the side-wall contacts.
     */
    sideHandles?: boolean;

    /** What the carton is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Reference carton specimen for callers without a measured box: 430 by 330 by
   * 360 mm exterior and 0.6 kg empty mass. Pass all four dimensions explicitly
   * to `create`; they remain required inputs, not defaults.
   */
  export const REFERENCE: Readonly<
    Pick<IParams, "width" | "height" | "depth" | "mass">
  > = {
    width: 0.43,
    height: 0.33,
    depth: 0.36,
    mass: 0.6,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, handles and mass of a carton. Absent sizes are those of {@link REFERENCE}. */
  export interface IPartParams {
    /** Outside width along `X`, metres. */
    readonly width?: PartMeasure;

    /** Outside height with the shut flaps, metres. */
    readonly height?: PartMeasure;

    /** Outside depth along `Z`, metres. */
    readonly depth?: PartMeasure;

    /** Thickness of the board, metres; that of {@link BUILD} when absent. */
    readonly board?: PartMeasure;

    /**
     * Reach of each inner flap in metres. By default each reaches half the depth or stops
     * one board thickness short of the centre line, whichever comes first.
     */
    readonly minorReach?: PartMeasure;

    /** Mounts the bar of {@link BUILD} on each side that has no handle of its own. */
    readonly sideHandles?: boolean;

    /**
     * Another handle on that side. Its port `base` comes to the middle of the wall, `+Y`
     * outward and `+X` along the depth, and it has the site `grip`.
     */
    readonly leftHandle?: IAutoMoviePart | IAutoMoviePartUse;
    readonly rightHandle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the empty carton, kilograms. Absent, the default carton has the mass of
     * {@link REFERENCE} and any other one weighs by its board.
     */
    readonly kg?: number;
  }

  /**
   * Declare an empty carton standing on the origin, its flaps shut.
   *
   * The controls `frontFlap`, `backFlap`, `leftFlap` and `rightFlap` fold the flaps out from 0
   * to 180 degrees. It has `rest`, `inside`, `mouth` and the contacts of {@link Affordance}.
   * Without a handle a side is held at its wall.
   *
   * @param params What differs from the reference carton.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBoxPart(params, REFERENCE);
  }
}
