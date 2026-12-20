import type { IAutoMovieCompilerLocation, IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { GOLF_CLUB_BANDS } from "../../../internal/sport-implements/GOLF_CLUB_BANDS";
import { GOLF_CLUB_KINDS } from "../../../internal/sport-implements/GOLF_CLUB_KINDS";
import { GOLF_CLUB_UNITS } from "../../../internal/sport-implements/GOLF_CLUB_UNITS";
import { createGolfClubArchetype } from "../../../internal/sport-implements/createGolfClubArchetype";

/** Public operations for Auto Movie Archetype Golf Club. */
export namespace AutoMovieArchetypeGolfClub {
  /**
   * The kinds:
   *
   * - `driver`: a driver.
   * - `iron`: a mid iron, a 7-iron.
   * - `putter`: a putter.
   */
  export type Kind = "driver" | "iron" | "putter";

  /**
   * The affordance ids:
   *
   * - `grip`: the grip, taken from `-Z`, its length along the shaft.
   * - `primaryGrip`, `supportGrip`: the adjacent single-hand halves, nearest
   *   the clubhead and butt respectively.
   * - `face`: the striking face toward `+Z`, its `+X` toward the toe.
   * - `head`: the head's centre, its `+Y` down the shaft's line out of the club.
   */
  export type Affordance = "grip" | "primaryGrip" | "supportGrip" | "face" | "head";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the sole to the grip's end.
   * - `headWidth`: the head from heel to toe.
   * - `headDepth`: the head from the face to the back.
   * - `gripDiameter`: the grip's.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "headWidth"
    | "headDepth"
    | "gripDiameter"
    | "mass";

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    /** Density relative to the unweighted parts of this model. */
    headDensity: number;
    shaftDiameter: number;
    headHeight: number;
    gripLength: number;
    gripDiameter: number;
    mass: number;
    headWidth: number;
    headDepth: number;
    /** Which club. */
    kind: Kind;

    /** The model's id, unique in a scene; `golfClub` when absent. */
    id?: string;
  }

  /**
   * A golf club: a driver, an iron or a putter.
   *
   * It stands on its head's sole at the origin, the shaft straight up along
   * `+Y` to the grip's end, the head's toe toward `+X` and its face toward
   * `+Z`. `grip` is the grip both hands close on; `face` the striking face, its
   * `+Y` out of it; `head` the head's centre, its `+Y` running out of the club
   * down the shaft's line: a swing carries `head` through the ball as its
   * working point (`tip`) with `face` leading as its edge (`edge`).
   *
   * @param params The kind and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeGolfClub.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGolfClub.Affordance,
    AutoMovieArchetypeGolfClub.Dimension
  > {
    return createGolfClubArchetype(params, seed);
  }

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = GOLF_CLUB_KINDS;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = GOLF_CLUB_UNITS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = GOLF_CLUB_BANDS;
}
