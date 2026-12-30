import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import{ kindsOf } from "../../../internal/authored-measures/kindsOf";
import { declareThrowingCirclePart } from "../../../internal/sport-parts/declareThrowingCirclePart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { THROWING_CIRCLE_BANDS } from "../../../internal/sport-implements/THROWING_CIRCLE_BANDS";
import { THROWING_CIRCLE_UNITS } from "../../../internal/sport-implements/THROWING_CIRCLE_UNITS";
import { createThrowingCircleArchetype } from "../../../internal/sport-implements/createThrowingCircleArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** The circle or the runway a shot, discus, hammer or javelin is thrown from. */
export namespace AutoMovieArchetypeThrowingCircle {
  /**
   * The throwing events: the shot put with a stop board on its circle, the discus
   * and the hammer with a circle alone, and the javelin with a runway.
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
   * - `sectorNear`: how far from its centre the sector's lines begin; clear of the
   *   circle and its stop board when absent.
   * - `sector`: the angle between the sector's lines, degrees. That of a runway follows
   *   from its width and its arc.
   *
   * A stop board has:
   *
   * - `stopSpan`: how much of the circle the board's arc takes, degrees.
   * - `stopWidth`: how deep the board is at the middle, where it is narrowest.
   * - `stopHeight`: how high it stands above the circle's floor.
   *
   * A runway has:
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
   * What follows from the stated figures: half the runway width and sector, the angle at which the
   * stop board's arc ends and its chord, and the javelin arc's end angle and depth.
   */
  export type Derived =
    | "halfWidth"
    | "halfSector"
    | "stopEnd"
    | "stopChord"
    | "arcEnd"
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

  /**
   * The parts that have a color of their own:
   *
   * - `floor`: the ground inside the circle.
   * - `runway`: the javelin's.
   * - `paint`: the lines, the rim, the arc and the stop board.
   */
  export type Colored = "floor" | "runway" | "paint";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.throwingCircle;

  /**
   * The parameters: the event or the parts of a place of no event, and any figure of
   * it but what is derived. Without an event the author states the circle's
   * `diameter` or the runway's `length`.
   */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, Derived>, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** How far the circle's or the runway's top stands above the floor, metres. */
    lineHeight: number;
    /** The event whose parts and rule the place has; the author's own when absent. */
    event?: Event;

    /** Whether the throw is made from a runway up to an arc; the event's when absent. */
    runway?: boolean;

    /** Whether a stop board crosses the front of the circle; the event's when absent. */
    stopBoard?: boolean;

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
   * Use `detail: "high"` for the broken edges of the rim and of the stop board's foot.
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
    const { detail, ...circle } = params;
    return dressModel(
      createThrowingCircleArchetype(circle, seed),
      detail,
      SPORT_DRESSES.throwingCircle,
    );
  }

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = THROWING_CIRCLE_UNITS;

  /** The bands of each event. */
  export const BANDS: Readonly<
    Record<Event, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = THROWING_CIRCLE_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    event: kindsOf<Event>({
      shot: true,
      discus: true,
      hammer: true,
      javelin: true,
    }),
  } as const;

  /** Reference mass and line height in kilograms and metres. */
  export const REFERENCE = { mass: 5, lineHeight: 0.005 } as const;

  /** A field throwing circle or javelin runway as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, Derived | "mass">, PartMeasure>>> {
    readonly event?: Event;
    readonly runway?: boolean;
    readonly stopBoard?: boolean;
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a field throwing circle or javelin runway as one part facing `+Z`.
   *
   * Exposes `circle` (circle events) or `arc` (javelin runway).
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareThrowingCirclePart(params);
  }
}
