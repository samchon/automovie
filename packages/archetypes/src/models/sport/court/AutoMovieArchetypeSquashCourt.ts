import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareSquashCourtPart } from "../../../internal/sport-parts/declareSquashCourtPart";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import{ SQUASH_COURT_REFERENCE } from "../../../internal/sport-implements/SQUASH_COURT_REFERENCE";
import { SQUASH_COURT_UNITS } from "../../../internal/sport-implements/SQUASH_COURT_UNITS";
import { createSquashCourtArchetype } from "../../../internal/sport-implements/createSquashCourtArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A squash court with its four walls, tin and lines. */
export namespace AutoMovieArchetypeSquashCourt {
  /**
   * A squash court, the World Squash Federation's singles court unless the
   * author states other sizes: the floor 9.75 m long along Z and 6.4 m wide
   * along X, the front wall at +Z standing to its 4.57 m out line, the side
   * walls falling from it to the back wall's 2.13 m out line, and the tin's top
   * 48 cm above the floor across the front wall. The model's origin is the
   * floor's centre, and the scene's ground is the floor.
   *
   * A ball is out above a wall's out line, so the walls stand to their lines:
   * what they return is in play. `face`, `back` and `tin` are the walls' and
   * the tin's centres on their faces, `t` the floor's short-line centre a rally
   * returns to. Left is `+X`, the left of a player who faces the front wall.
   *
   * Use `detail: "high"` for the sloping top of the tin.
   *
   * @param params The mass and any size the author states.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeSquashCourt.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSquashCourt.Affordance,
    AutoMovieArchetypeSquashCourt.Dimension
  > {
    const { detail, ...court } = params;
    return dressModel(
      createSquashCourtArchetype(court, seed),
      detail,
      SPORT_DRESSES.squashCourt,
    );
  }

  /* Companion types and constants of {@link AutoMovieArchetypeSquashCourt.create}. */
  /**
   * `face` and `back`, the walls' centres; `tin`, the tin's top centre; `t`,
   * the short line's centre on the floor.
   */
  export type Affordance = "face" | "back" | "tin" | "t";

  /**
   * The sizes that are the reference's unless the author states them, metres:
   *
   * - `length`, `width`: the floor between the walls' inner faces.
   * - `front`, `back`: how high the front and the back wall stand.
   * - `tin`, `tinDepth`: the tin's height and how far it stands off the wall.
   * - `short`: the short line's distance from the front wall.
   * - `thickness`: the walls'.
   */
  export type Shape =
    | "length"
    | "width"
    | "front"
    | "back"
    | "tin"
    | "tinDepth"
    | "short"
    | "thickness";

  /** The dimensions: a {@link Shape} and `mass`, the court's in kilograms. */
  export type Dimension = Shape | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SQUASH_COURT_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE = {
    ...SQUASH_COURT_REFERENCE,
    mass: 20000,
  } as const;

  /**
   * The parts that have a color of their own:
   *
   * - `walls`: all four.
   * - `tin`: the strip along the foot of the front wall.
   */
  export type Colored = "tin" | "walls";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.squashCourt;

  /** The author states the mass, and any size other than the rule's. */
  export interface IParams
    extends Partial<Record<Shape, number>>, AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** The court's whole mass, kilograms. */
    mass: number;

    /** The model's id, unique in a scene; `squashCourt` when absent. */
    id?: string;
  }

  /** A squash court enclosure as one part, metres and kilograms. */
  export interface IPartParams extends Readonly<Partial<Record<Shape, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a squash court enclosure as one part centred on the floor at the origin.
   *
   * Exposes `face`, `back`, `tin` and `t`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareSquashCourtPart(params);
  }
}
