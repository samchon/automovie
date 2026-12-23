import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { THROWING_CIRCLE_BANDS } from "../../../internal/sport-implements/THROWING_CIRCLE_BANDS";
import { THROWING_CIRCLE_REFERENCE } from "../../../internal/sport-implements/THROWING_CIRCLE_REFERENCE";
import { THROWING_CIRCLE_UNITS } from "../../../internal/sport-implements/THROWING_CIRCLE_UNITS";
import { createThrowingCircleArchetype } from "../../../internal/sport-implements/createThrowingCircleArchetype";

/** Constructs the throwing circle archetype from its recipe. */
export namespace AutoMovieArchetypeThrowingCircle {
  /**
   * The throwing event the circle is laid out for: the shot put, the discus,
   * the hammer or the javelin.
   */
  export type Event = "shot" | "discus" | "hammer" | "javelin";

  /**
   * The affordance ids: `circle`, a circle's top; `arc`, the javelin arc's
   * middle.
   */
  export type Affordance = "circle" | "arc";

  /**
   * The sizes that are the reference's unless the author states them, metres
   * unless stated. A circle has:
   *
   * - `sunk`: how far its floor lies below its rim's top.
   * - `rim`: the rim's thickness.
   * - `sectorNear`: how far from its centre the sector's lines begin.
   *
   * A shot's circle has a stop board besides:
   *
   * - `stopSpan`: how much of the circle the board's arc takes, degrees.
   * - `stopWidth`: how deep the board is at the middle, where it is narrowest.
   * - `stopHeight`: how high it stands above the circle's floor.
   *
   * A javelin's runway has:
   *
   * - `width`: from line to line.
   * - `radius`, `arcWidth`: the arc's rear edge's radius, and the arc's own width.
   *
   * Every place has:
   *
   * - `line`: the width of the lines beside the circle or the runway and of the
   *   sector's.
   * - `lineLength`: how far the line on either side of the circle or of the arc
   *   runs out.
   * - `tape`: how thick a line of the sector is.
   * - `sector`: the angle between the sector's lines, degrees.
   * - `sectorLength`: how far the sector's lines are laid.
   */
  export type Shape =
    | "sunk"
    | "rim"
    | "sectorNear"
    | "stopSpan"
    | "stopWidth"
    | "stopHeight"
    | "width"
    | "radius"
    | "arcWidth"
    | "line"
    | "lineLength"
    | "tape"
    | "sector"
    | "sectorLength";

  /**
   * What follows from the stated figures: half the sector and how far along the
   * throw a circle's sector begins, the angle at which the stop board's arc ends
   * and its chord, and the javelin arc's diameter, end angle, chord and depth.
   */
  export type Derived =
    | "halfSector"
    | "sectorStart"
    | "stopEnd"
    | "stopChord"
    | "arcDiameter"
    | "arcEnd"
    | "arcSpan"
    | "arcReach";

  /**
   * The dimensions, metres unless stated:
   *
   * - `diameter`: a circle's inside diameter.
   * - `length`: the javelin runway's, back from the arc.
   * - `lineHeight`: how far the place's floor stands above the ground.
   * - `mass`: kilograms, of the whole place.
   * - a {@link Shape} or what is {@link Derived} from them.
   */
  export type Dimension =
    | Shape
    | Derived
    | "diameter"
    | "length"
    | "lineHeight"
    | "mass";

  /** What a size is for each event where the author states none. */
  export const REFERENCE: Readonly<
    Record<Event, Readonly<Partial<Record<Shape, number>>>>
  > = THROWING_CIRCLE_REFERENCE;

  /** The parameters: the event, and any figure of it but what is derived. */
  export interface IParams
    extends Partial<Record<Exclude<Dimension, Derived>, number>> {
    location: IAutoMovieCompilerLocation;
    mass: number;
    /** How far the circle's or the runway's top stands above the floor, metres. */
    lineHeight: number;
    /** The event the place serves. */
    event: Event;

    /** The model's id, unique in a scene; `throwingCircle` when absent. */
    id?: string;
  }

  /**
   * A field event's throwing place: a throwing circle in its rim for the shot,
   * the discus or the hammer, or the javelin's runway between its lines with its
   * arc, and the first stretch of the landing sector's lines. The shot's circle
   * has a stop board. The cage round a hammer's or a discus's circle is a
   * structure of its own and is not part of this one.
   *
   * The place is laid on the floor as a portable circle is, not let into it, and
   * the throw goes along `+Z`. A circle is centred on the origin; `circle` is the
   * top of its floor inside the rim, `+Y` up, its width and depth the inside
   * diameter. A javelin runway ends at the origin, where the middle of its arc
   * crosses the runway's axis; `arc` is that point on its top, `+Y` up, its
   * width the runway's and its depth the arc's radius, whose centre lies that
   * far back along `-Z`.
   *
   * @param params The event and any figure the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeThrowingCircle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeThrowingCircle.Affordance,
    AutoMovieArchetypeThrowingCircle.Dimension
  > {
    return createThrowingCircleArchetype(params, seed);
  }

  /** Every event, for a caller that reads one at run time. */
  export const EVENTS: readonly Event[] = [
    "shot",
    "discus",
    "hammer",
    "javelin",
  ];

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = THROWING_CIRCLE_UNITS;

  /** The bands of each event. */
  export const BANDS: Readonly<
    Record<Event, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = THROWING_CIRCLE_BANDS;
}
