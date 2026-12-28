import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import{ GOLF_TEE_REFERENCE } from "../../../internal/sport-implements/GOLF_TEE_REFERENCE";
import { GOLF_TEE_UNITS } from "../../../internal/sport-implements/GOLF_TEE_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRAWINGS } from "../../../internal/sport-implements/SPORT_DRAWINGS";
import { createGolfTeeArchetype } from "../../../internal/sport-implements/createGolfTeeArchetype";
import { declareGolfTeePart } from "../../../internal/sport-parts/declareGolfTeePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A golf tee planted in the turf. */
export namespace AutoMovieArchetypeGolfTee {
  /**
   * Build a turned tee that supports the ball above the turf: a stem that flares
   * to a level seat with a low lip round it. The origin is the turf line. The
   * spike below it is built only where the author states how deep it goes, since a
   * level floor has no room for one.
   *
   * Use `detail: "high"` for a shank that runs into the cup in one hollow curve.
   *
   * @param params The scene id, the seat's height and any other size.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeGolfTee.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<"seat", AutoMovieArchetypeGolfTee.Dimension> {
    const { detail, ...tee } = params;
    return dressModel(
      createGolfTeeArchetype(tee, seed),
      detail,
      [],
      () => SPORT_DRAWINGS.golfTee,
    );
  }

  /**
   * The sizes that are the reference's unless the author states them, metres:
   *
   * - `stem`, `head`: the stem's radius and the lip's outer one.
   * - `seat`: the radius of the level seat, where the lip begins to rise.
   * - `lip`, `lipWidth`: how high the lip stands over the seat, and how wide its
   *   top is.
   * - `flare`: how far below the seat the stem begins to widen.
   * - `point`: the radius of the spike's end.
   */
  export type Shape =
    | "stem"
    | "head"
    | "seat"
    | "lip"
    | "lipWidth"
    | "flare"
    | "point";

  /**
   * The dimensions: a {@link Shape}, `height`, the seat's above the turf, and
   * `buried`, the spike's below it, metres, and `mass`, which the compiler finds
   * from the wood's density in kilograms.
   */
  export type Dimension = Shape | "height" | "buried" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    GOLF_TEE_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE = {
    ...GOLF_TEE_REFERENCE,
    density: 600,
    height: 0.015,
  } as const;

  /**
   * The parts that have a color of their own:
   *
   * - `tee`: all of it.
   */
  export type Colored = "tee";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.golfTee;

  /** The tee's sizes and identity. */
  export interface IParams
    extends Partial<Record<Shape, number>>, AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Wood density in kilograms per cubic metre. */
    density: number;
    /** The seat's height above the turf, metres. */
    height: number;
    /** How deep the spike goes below the turf, metres; no spike when absent. */
    buried?: number;
    /** A unique prop id. */
    id?: string;
  }

  /** A tee that is one part, its sizes in metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Shape, PartMeasure>>> {
    /** The cup's height above the turf. */
    readonly height?: PartMeasure;

    /** How deep the spike goes below the turf; no spike when absent. */
    readonly buried?: PartMeasure;
    readonly densityKgPerM3?: number;
    readonly material?: string;

    /** Its color, `#rrggbb`; that of {@link COLORS} when absent. */
    readonly color?: string;
  }

  /**
   * Declare a golf tee as one part whose `base` is the turf line.
   *
   * A ball stands on `seat`, the level cup inside the lip, which `mount` names too.
   *
   * @param params The sizes; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareGolfTeePart(params);
  }
}
