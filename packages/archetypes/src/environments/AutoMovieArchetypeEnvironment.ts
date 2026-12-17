import type { IAutoMovieEnvironmentItem } from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../architecture/building/AutoMovieArchetypeElevator";
import { createLift } from "../internal/lift-construction/createLift";

/** Public operations for Auto Movie Environment. */
export namespace AutoMovieArchetypeEnvironment {
  /**
   * A stop aligned to a named world sill. The sill must lie on the shaft axis
   * with the same upright orientation and landing direction.
   */
  export interface ILiftAnchorStop {
    /** Selects an anchored stop; optional, since `anchor` alone implies it. */
    type?: "anchor";
    /** Existing placed anchor whose upright sill the shaft must align to. */
    anchor: string;
    /** Not admitted: the anchor sets the stop's height. */
    height?: never;
  }

  /** A tagged stop at a lift-local floor height. */
  export interface ILiftHeightStop {
    /** Selects a stop at a local height. */
    type: "height";
    /** Finite floor height above the lift placement, in metres. */
    height: number;
    /** Not admitted: the height places the stop. */
    anchor?: never;
  }

  /** A local metre height or a named world sill constraint. */
  export type ILiftStop = number | ILiftHeightStop | ILiftAnchorStop;

  /** The stop the cab stands at and the state of its two door layers. */
  export interface ILiftRest {
    /** Key of the stop whose sill the cab meets. */
    stop: string;

    /** The state of the cab's doors and of that stop's landing doors. */
    doors: "closed" | "open";
  }

  /**
   * A lift's shaft, stops and rest state. The stock car determines the
   * aperture for both door layers. Adjacent sills must be farther apart than
   * the door height for their openings to fit.
   */
  export interface ILiftProps {
    /**
     * At least two named local-height or anchor constraints on one vertical
     * shaft.
     */
    stops: Readonly<Record<string, ILiftStop>>;

    /** Where the cab stands and whether its doors are open. */
    rest: ILiftRest;

    /**
     * Metres between the cab floor edge and the fixed landing edge, at least
     * the cab leaf's depth of 0.03.
     *
     * @minimum 0.03
     */
    gap: number;

    /**
     * Positive landing floor depth beyond its edge, metres along local +Z.
     *
     * @exclusiveMinimum 0
     */
    landingDepth: number;

    /** The catalogue car choices. The composer owns the instance id. */
    car?: Omit<AutoMovieArchetypeElevator.IParams, "id">;
  }

  /**
   * Define a lift whose cab, door panels and stopped landings can be staged
   * together. Local +Y is up and +Z points out of the cab. The module exports
   * `<stop>` at the sill, `<stop>/approach` at the landing's outer edge and
   * `<stop>/call` on the fixed button. The cab, prop `<lift>/cab`, and each
   * landing, prop `<lift>/stops/<stop>/landing`, carry a `floor` and an
   * aperture-width `sill` surface, where `<lift>` is the placed module's scoped
   * id.
   *
   * The connector `travel` holds the cab's prismatic joint along +Y, with one
   * state per stop. Each stop's landing door opening states its two leaves'
   * travel as an `operation`: prismatic panels `leftDoor` and `rightDoor`, each
   * sliding out toward its own side by half the clear width, with states
   * `closed` and `open`. The swept volume and the environment's `clearance`
   * findings read it.
   *
   * @param input The stops, the rest state and the clearances.
   * @returns A module that supplies the shaft, the cab and its landings.
   *   Placement reports findings on the dimensions, the stops and the rest
   *   state.
   */
  export function lift(
    input: ILiftProps,
  ): IAutoMovieEnvironmentItem["use"] {
    return createLift(input);
  }
}
