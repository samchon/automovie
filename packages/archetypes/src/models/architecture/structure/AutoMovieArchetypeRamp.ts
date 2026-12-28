import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareRampPartParams } from "../../../internal/architecture-parts/IDeclareRampPartParams";
import { declareRampPart } from "../../../internal/architecture-parts/declareRampPart";

import { RAMP_BANDS } from "../../../internal/building-access/RAMP_BANDS";
import { RAMP_BUILD } from "../../../internal/building-access/RAMP_BUILD";
import { RAMP_COLORS } from "../../../internal/building-access/RAMP_COLORS";
import { RAMP_UNITS } from "../../../internal/building-access/RAMP_UNITS";
import { createRampArchetype } from "../../../internal/building-access/createRampArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Creates a straight incline with a level top landing and handrails. */
export namespace AutoMovieArchetypeRamp {
  /**
   * Creates a straight ramp that rises along `+Z` from nominal floor level.
   *
   * The `slope` contact spans the incline from the floor line to `top`, with its
   * normal inclined. `landing` covers the level platform beyond `top`. Every
   * rise of this family needs handrails on both sides, which stand outside the
   * clear width unless `rail` leaves them out.
   *
   * @param params Scene ID, rail sides, and any fixed rise, slope, width, rail
   *   size or total mass.
   * @param seed Compiler seed for free measurements and options. Supply all
   *   free inputs when no enclosing seed is available.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRamp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRamp.Affordance,
    AutoMovieArchetypeRamp.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createRampArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.ramp,
    );
  }

  /**
   * Depth of the top landing along `+Z` where the author states none, 1.525 m,
   * the least the accessibility standard takes.
   */
  export const LANDING: number = RAMP_BUILD.landing;

  /** Handrail selection seen while facing uphill along `+Z`. */
  export type Rail = "left" | "right" | "both" | "none";

  /** What a ramp is made to, metres. */
  export interface IBuild {
    /** Depth of the top landing. */
    landing: number;

    /** The rail's level run past the foot and past the crest. */
    extension: number;

    /** The farthest one post stands from the next, along the slope. */
    posts: number;
  }

  /** The build a ramp takes where the author states none. */
  export const BUILD: Readonly<IBuild> = RAMP_BUILD;

  /**
   * What of a ramp has a color of its own:
   *
   * - `ramp`: the ramp and its landings.
   * - `rail`: the rails and posts.
   */
  export type Colored = "ramp" | "rail";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = RAMP_COLORS;

  /**
   * Names the contacts for staging travel up the ramp.
   *
   * `slope` is the full nominal inclined surface, `top` its uphill edge facing
   * `-Z`, and `landing` the level surface beyond that edge. `leftRail` and
   * `rightRail`, when present, are sloped bars on `+X` and `-X`. `leftHandrail`
   * and `rightHandrail` are the same bars as the line a hand glides along, from
   * the foot to the crest.
   */
  export type Affordance =
    | "slope"
    | "top"
    | "landing"
    | "leftRail"
    | "rightRail"
    | "leftHandrail"
    | "rightHandrail";

  /**
   * Measurements of the flight and the full ramp body.
   *
   * `slope` is rise divided by horizontal run. `run` and inclined `length` are
   * compiler-resolved in metres. `rise` is the landing height in metres,
   * `width` the clear width across the run in metres, `railHeight` the vertical
   * height above the face to the rail's top, `railDiameter` the diameter of rail
   * and posts, and `mass` the whole model's kilograms.
   */
  export type Dimension =
    | "run"
    | "length"
    | "slope"
    | "rise"
    | "width"
    | "railHeight"
    | "railDiameter"
    | "mass";

  /**
   * A ratio for `slope`, metres for `run`, `length`, `rise`, `width` and
   * the rail, and kilograms for `mass`.
   */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RAMP_UNITS;

  /**
   * Sets optional fixed ramp dimensions and the scene ID.
   *
   * Supply width and mass. The compiler resolves run and inclined length. The ADA
   * Standards ask for a slope of at most 1:12 (405.2) and a clear width of 36 in,
   * 0.915 m (405.5). An author may state others.
   */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Exclude<Dimension, "run" | "length">, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    width: number;
    mass: number;

    /** Rail sides while facing uphill; both when absent. */
    rail?: Rail;

    /** Scene-unique model ID. Defaults to `ramp`. */
    id?: string;

    /** What the ramp is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Slope and rise can be drawn within these intervals.
   */
  export const BANDS: Readonly<Record<"slope" | "rise", IAutoMovieModelBand>> =
    RAMP_BANDS;

  /** Reference width and mass in metres and kilograms. */
  export const REFERENCE = { width: 1, mass: 300 } as const;

  /** Parameters for declaring an inclined ramp as a reusable part. */
  export type IPartParams = IDeclareRampPartParams;

  /**
   * Declare a straight inclined ramp with top landing and optional handrails
   * as a composable part. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for concrete bevels and flanged handrail posts.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareRampPart(params);
  }
}
