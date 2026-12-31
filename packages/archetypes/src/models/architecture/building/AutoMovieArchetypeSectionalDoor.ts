import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareSectionalDoorPartParams } from "../../../internal/architecture-parts/IDeclareSectionalDoorPartParams";
import { declareSectionalDoorPart } from "../../../internal/architecture-parts/declareSectionalDoorPart";

import { SECTIONAL_DOOR_BUILD } from "../../../internal/building-openings/SECTIONAL_DOOR_BUILD";
import { SECTIONAL_DOOR_COLORS } from "../../../internal/building-openings/SECTIONAL_DOOR_COLORS";
import { SECTIONAL_DOOR_REFERENCE } from "../../../internal/building-openings/SECTIONAL_DOOR_REFERENCE";
import { SECTIONAL_DOOR_UNITS } from "../../../internal/building-openings/SECTIONAL_DOOR_UNITS";
import { createSectionalDoorArchetype } from "../../../internal/building-openings/createSectionalDoorArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a door of level panels that runs up under the ceiling, as a garage has. */
export namespace AutoMovieArchetypeSectionalDoor {
  /**
   * Declare a shut sectional door behind an opening in a wall.
   *
   * The opening stands on the floor about the origin, and the street lies toward
   * `+Z`. The inner face of the wall is the plane `Z = 0`: the shut door lies against
   * it, with its tracks on either side. They bend inward over the opening and run
   * back level toward `-Z` for the height of the door. The room behind the wall needs
   * that depth, and the bend's radius over the opening.
   *
   * The channel `lift` states how many metres the door has gone up its tracks: 0
   * shut, and at most until the handle reaches the opening's head.
   *
   * @param params Source location, optional scene ID and every dimension.
   * @param seed Compiler seed, unused: every dimension is stated.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeSectionalDoor.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSectionalDoor.Affordance,
    AutoMovieArchetypeSectionalDoor.DrawDimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createSectionalDoorArchetype(physical, seed),
      detail,
      FITTING_DETAILS.sectionalDoor,
    );
  }

  /**
   * - `panel0`, `panel1` and so on: the outer faces of the panels, from the lowest
   *   up. Each goes with its panel.
   * - `grip0`: the handle low on the outside, which a hand lifts the door by. It
   *   goes with the lowest panel.
   * - `passage`: the opening, `+Z` through.
   */
  export type Affordance = `panel${number}` | "grip0" | "passage";

  /**
   * `width` and `height` of the opening, which the shut door covers, and
   * `thickness` of a panel, metres, and `mass` of the whole door, kilograms.
   */
  export type Dimension = "width" | "height" | "thickness" | "mass";

  /** Opening dimensions and the number of panels sharing the opening. */
  export type DrawDimension = Dimension | "panels";

  /** Source location, optional scene ID and every dimension. */
  export interface IParams extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `sectionalDoor`. */
    id?: string;

    /** What differs from {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What a sectional door is made to, metres unless stated. */
  export interface IBuild {
    /**
     * How many equal panels stand over each other.
     *
     * @type uint32
     * @minimum 1
     */
    panels: number;

    /** What stays free between two panels. */
    joint: number;

    /**
     * Radius of the tracks' bend over the opening, to the panels' inner faces.
     *
     * @exclusiveMinimum 0
     */
    radius: number;

    /** Width and depth of a track. */
    track: number;

    /** What stays free between the door and a track. */
    side: number;

    /** The handle on the lowest panel: its middle `above` the floor, and its size. */
    handle: {
      above: number;
      width: number;
      height: number;
      depth: number;
    };
  }

  /** The build of a door whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = SECTIONAL_DOOR_BUILD;

  /**
   * What of a sectional door has a color of its own:
   *
   * - `panel`: the panels.
   * - `track`: the tracks.
   * - `handle`: the handle.
   */
  export type Colored = "panel" | "track" | "handle";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> =
    SECTIONAL_DOOR_COLORS;

  /** Metres for lengths, kilograms for the mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SECTIONAL_DOOR_UNITS;

  /** One door for a car; its sizes are estimates. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    SECTIONAL_DOOR_REFERENCE;

  /** Parameters for declaring a sectional door as a reusable part. */
  export type IPartParams = IDeclareSectionalDoorPartParams;

  /**
   * Declare a multi-panel sectional door as a composable part with `lift` travel,
   * `panel0..N`, `grip0` and `passage`. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for ribbed panels and profiled handle.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareSectionalDoorPart(params);
  }
}
