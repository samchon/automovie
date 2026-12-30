import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareWindowPartParams } from "../../../internal/architecture-parts/IDeclareWindowPartParams";
import { declareWindowPart } from "../../../internal/architecture-parts/declareWindowPart";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { WINDOW_BANDS } from "../../../internal/building-openings/WINDOW_BANDS";
import { WINDOW_BUILD } from "../../../internal/building-openings/WINDOW_BUILD";
import { WINDOW_COLORS } from "../../../internal/building-openings/WINDOW_COLORS";
import { WINDOW_UNITS } from "../../../internal/building-openings/WINDOW_UNITS";
import { createWindowArchetype } from "../../../internal/building-openings/createWindowArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A window in its frame, whose glazed sash turns about a stile or slides. */
export namespace AutoMovieArchetypeWindow {
  /**
   * The kinds of window sash:
   *
   * - `casement`: a hinged casement turning about its right edge.
   * - `hung`: a lower sash sliding up over a fixed upper one.
   * - `sliding`: the `+X` sash sliding along `-X` over a fixed one.
   */
  export type Kind = "casement" | "hung" | "sliding";

  /**
   * Movable `sash`, its riding `grip`, fixed `sillEdge` ledge and fixed frame
   * `aperture`, the whole opening with every sash in it.
   */
  export type Affordance = "sash" | "grip" | "sillEdge" | "aperture";

  /**
   * Opening width and height, sill height, applicable handle height and linear
   * travel in metres. The handle's height counts from the floor, or from the
   * opening's foot where the window states no sill height. `swing` is in degrees and mass in kilograms.
   * `fractureEnergy` is the author's pane calibration in joules, never drawn and
   * present only when given.
   */
  export type Dimension =
    | "width"
    | "height"
    | "sillHeight"
    | "handleHeight"
    | "swing"
    | "travel"
    | "mass"
    | "fractureEnergy";

  /** Opening dimensions and the minimum frame spans occupied by the sash rails. */
  export type DrawDimension = Dimension | "stilesWidth" | "railsHeight";

  /**
   * Required sash kind, optional scene ID, applicable measurements and optional
   * pane fracture calibration.
   */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    mass: number;
    width: number;
    height: number;

    /**
     * The sill's height above the floor, which stands the window on a piece of
     * wall of its own. Absent, the window fills the hole of a wall that is there:
     * its frame alone, the opening's foot at the origin, and its handle halfway up
     * the sash unless `handleHeight` is stated.
     *
     * @exclusiveMinimum 0
     */
    sillHeight?: number;

    /** Selects the sash structure, travel axis and applicable bands. */
    kind: Kind;

    /** Scene object ID, defaulting to `window`. */
    id?: string;

    /** What the window is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * Optional finite positive scene-specific parameter for simulated pane
     * fracture, in joules.
     *
     * @exclusiveMinimum 0
     */
    fractureEnergy?: number;
  }

  /** What a window is made to, metres. */
  export interface IBuild {
    /** The face width of a sash's rails and stiles. */
    rail: number;

    /** The depth of a sash. */
    depth: number;

    /** The thickness of the glass. */
    pane: number;

    /** The depth of the wall and the frame. */
    wall: number;

    /** The face width of the frame round the opening. */
    frame: number;

    /** The bar a hand opens the sash by. */
    handle: IHandle;
  }

  /** A sash's bar, metres. */
  export interface IHandle {
    /** Its radius. */
    radius: number;

    /** Its length. */
    length: number;

    /** Its middle from the edge of a casement or a sliding sash. */
    inset: number;

    /** Its height above the sill on a hung sash. */
    rise: number;

    /** From the sash's face out to its axis. */
    stand: number;

    /** The radius of the two mounts that hold it. */
    mount: number;
  }

  /** The build a window takes where the author states none. */
  export const BUILD: Readonly<IBuild> = WINDOW_BUILD;

  /**
   * What of a window has a color of its own:
   *
   * - `frame`: the frame and the sashes.
   * - `glass`: the glass.
   * - `handle`: the handle.
   */
  export type Colored = "frame" | "glass" | "handle";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = WINDOW_COLORS;

  /**
   * Build a casement, hung or sliding window above its floor-level base, or in the
   * hole of a wall.
   *
   * A casement turns about its right edge on the `-Y` hinge axis. A hung sash
   * slides along `+Y`, and a sliding sash moves along `-X`, each on a track
   * before the fixed sash's and at most until the two lie one over the other. The
   * `grip` travels with the sash. The `sillEdge` and `aperture` stay fixed.
   *
   * @param params Required kind, optional scene ID, applicable measurements and
   *   optional simulated pane fracture calibration.
   * @param seed Compiler seed for free measurements and options. Supply all
   *   free inputs when no enclosing seed is available.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeWindow.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWindow.Affordance,
    AutoMovieArchetypeWindow.DrawDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createWindowArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.window,
    );
  }

  /** The three accepted sash kinds in casement, hung and sliding order. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    casement: true,
    hung: true,
    sliding: true,
  });

  /** Units used for window sizes, sash motion, assembled mass and pane fracture. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = WINDOW_UNITS;

  /**
   * Applicable dimensions by sash kind. Casements require a swing angle and
   * sliding kinds require linear travel.
   */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = WINDOW_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Reference measurements for each kind, in metres, kilograms and degrees. */
  export const REFERENCE = {
    casement: {
      width: 0.9,
      height: 1.05,
      sillHeight: 0.914,
      mass: 40,
      swing: 90,
    },
    hung: {
      width: 0.9,
      height: 1.05,
      sillHeight: 0.914,
      mass: 40,
      travel: 0.4,
    },
    sliding: {
      width: 0.9,
      height: 1.05,
      sillHeight: 0.914,
      mass: 40,
      travel: 0.25,
    },
  } as const;

  /** Parameters for declaring a casement, hung or sliding window as a reusable part. */
  export type IPartParams = IDeclareWindowPartParams;

  /**
   * Declare a casement, hung or sliding window as a composable part with moving
   * `sash`, riding `grip`, `sillEdge` and `aperture`. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for moulded frame rails and handle roses.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareWindowPart(params);
  }
}
