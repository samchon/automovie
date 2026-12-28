import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareBowlingLanePart } from "../../../internal/sport-parts/declareBowlingLanePart";
import{ BOWLING_LANE_PINS } from "../../../internal/sport-implements/BOWLING_LANE_PINS";
import { BOWLING_LANE_REFERENCE } from "../../../internal/sport-implements/BOWLING_LANE_REFERENCE";
import { BOWLING_LANE_UNITS } from "../../../internal/sport-implements/BOWLING_LANE_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createBowlingLaneArchetype } from "../../../internal/sport-implements/createBowlingLaneArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A ten-pin bowling lane with its approach, gutters and pin spots. */
export namespace AutoMovieArchetypeBowlingLane {
  /**
   * A lane with the foul line at Z=0, the approach along −Z and ten pin spots
   * in a triangle along +Z.
   *
   * It is the ten-pin lane of the USBC unless the author states other sizes,
   * such as a shorter lane for smaller pins.
   *
   * Use `detail: "high"` for gutters with round sides.
   *
   * @param params The mass and any size the author states.
   * @param seed Draws the lane's width inside the rule where none is stated.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeBowlingLane.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBowlingLane.Affordance,
    AutoMovieArchetypeBowlingLane.Dimension
  > {
    const { detail, ...lane } = params;
    return dressModel(
      createBowlingLaneArchetype(lane, seed),
      detail,
      SPORT_DRESSES.bowlingLane,
    );
  }

  /*
   * Authorable settings and local support and aim targets of the ten-pin lane. Pin sockets are numbered
   * from the headpin to the last row, which gives each separately placed pin its
   * own origin.
   */
  /**
   * Pin spots numbered in order by row from left to right as seen by the
   * bowler.
   */
  export const PINS: readonly Pin[] = BOWLING_LANE_PINS;

  /**
   * One pin spot's id, `pin1` the headpin's through `pin10`, the last row's
   * right end as the bowler sees it.
   */
  export type Pin =
    | "pin1"
    | "pin2"
    | "pin3"
    | "pin4"
    | "pin5"
    | "pin6"
    | "pin7"
    | "pin8"
    | "pin9"
    | "pin10";

  /**
   * The affordance ids, each frame unrotated with `+Y` up unless stated:
   *
   * - `approach`: the approach's floor behind the foul line, centred at its
   *   middle on `-Z`; it spans the lane and both gutters along `X`.
   * - `lane`: the lane's top at floor level, centred at its middle on `+Z`; it
   *   spans the lane's `width` along `X` and its length from the foul line to
   *   the pit along `Z`.
   * - `leftGutter`, `rightGutter`: the gutters' floors on `+X` and `-X`, the
   *   bowler's left and right, `gutterDrop` below the lane and `gutter` wide,
   *   running the lane's length.
   * - `foulLine`: the foul line's middle at the model's origin, a socket whose
   *   `+Y` points down the lane along `+Z` and whose `+X` runs along the line;
   *   a bowler's slide stops behind it.
   * - `pin1` to `pin10`: the ten pin spots on the lane's top in a triangle
   *   `spacing` apart, a socket each a pin stands on, numbered by row from the
   *   headpin and, in each row, from the bowler's left to right.
   */
  export type Affordance =
    | "approach"
    | "lane"
    | "leftGutter"
    | "rightGutter"
    | "foulLine"
    | Pin;

  /**
   * The sizes that are the reference's unless the author states them, metres:
   *
   * - `spacing`: from one pin spot to the next.
   * - `headpin`: from the foul line to the first pin.
   * - `pit`: from the first pin to the lane's end.
   * - `approach`: the approach's length, the foul line in it.
   * - `foulLine`: how broad the foul line is.
   * - `gutter`, `gutterDrop`: a gutter's width and its floor below the lane.
   * - `slab`: how thick the floor is.
   * - `spot`, `inlay`: a pin spot's radius and its thickness on the lane.
   */
  export type Shape =
    | "spacing"
    | "headpin"
    | "pit"
    | "approach"
    | "foulLine"
    | "gutter"
    | "gutterDrop"
    | "slab"
    | "spot"
    | "inlay";

  /**
   * The dimensions: a {@link Shape}, `width`, the lane's between its gutters in
   * metres, and `mass`, the whole lane's in kilograms.
   */
  export type Dimension = Shape | "width" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BOWLING_LANE_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE = {
    ...BOWLING_LANE_REFERENCE,
    mass: 1000,
  } as const;

  /**
   * The parts that have a color of their own:
   *
   * - `approach`, `foulLine`, `lane`, `gutters`, `pins`: each its own.
   */
  export type Colored = "approach" | "foulLine" | "lane" | "gutters" | "pins";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.bowlingLane;

  /** The whole lane's mass, and any size to state, in metres. */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "mass">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** The whole lane's mass, kilograms. */
    mass: number;
    /** Optional lane id; `bowlingLane` when absent. */
    id?: string;
  }

  /** A bowling lane as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a ten-pin bowling lane as one part with the foul line at `z = 0` and ten pin spots.
   *
   * Exposes `approach`, `lane`, `leftGutter`, `rightGutter`, `foulLine` and `pin1`..`pin10`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBowlingLanePart(params);
  }
}
