import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareWaterPoloGoalPart } from "../../../internal/sport-parts/declareWaterPoloGoalPart";
import { COURT_DRESSES } from "../../../internal/field-and-court/COURT_DRESSES";
import{ WATER_POLO_GOAL_BANDS } from "../../../internal/field-and-court/WATER_POLO_GOAL_BANDS";
import { WATER_POLO_GOAL_BUILD } from "../../../internal/field-and-court/WATER_POLO_GOAL_BUILD";
import { WATER_POLO_GOAL_UNITS } from "../../../internal/field-and-court/WATER_POLO_GOAL_UNITS";
import { createWaterPoloGoalArchetype } from "../../../internal/field-and-court/createWaterPoloGoalArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeFieldGoal } from "./AutoMovieArchetypeFieldGoal";

/** A floating water polo goal with its frame, floats and net. */
export namespace AutoMovieArchetypeWaterPoloGoal {
  /**
   * One floating water polo goal for deep water. The front of the aperture is Z
   * = 0, the waterline is Y = 0 and the playing area lies along +Z. The
   * recorded goal mouth is the inside opening from water to crossbar, without
   * counting the posts or the net. Frame and aperture dimensions follow the
   * federation. The net, its stays and the floats are `build`. The net's cords are
   * stiff; with a measured `mesh` the netting hangs limp and gives under a ball.
   *
   * Use `detail: "high"` for bars with rolled corners and foam floats in welded covers.
   *
   * @param params The pocket's depth and the goal's mass; the rules fix the rest.
   * @param seed The draw's seed.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeWaterPoloGoal.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWaterPoloGoal.Affordance,
    AutoMovieArchetypeWaterPoloGoal.Dimension
  > {
    const { detail, ...goal } = params;
    return dressModel(
      createWaterPoloGoalArchetype(goal, seed),
      detail,
      COURT_DRESSES.waterPoloGoal,
    );
  }

  /**
   * The affordance id `mouth`: the scoring opening in the goal's front plane `Z
   * = 0`, an unrotated frame at the waterline midway between the posts. The
   * opening is the inside `width` along `X` and the inside `height` from the
   * water to the crossbar, without the posts. With a measured `mesh` the `Hem` ids
   * say where the netting is tied.
   */
  export type Affordance = "mouth" | Hem;

  /**
   * The edges at which the netting is tied: under the crossbar and at the rail behind
   * it, and on each side at the post, the top stay and the rear stay.
   */
  export type Hem =
    | "hemCrossbar"
    | "hemRail"
    | `hem${"Post" | "Top" | "Rear"}${"Left" | "Right"}`;

  /**
   * Inside mouth width and height, post section, cleared pocket depth and mass. With a
   * `mesh`, `drop`, `run` and `slope` are how far its top falls to the rear, how
   * far it runs back and its length, worked out from the others.
   */
  export type Dimension =
    | "width"
    | "height"
    | "bar"
    | "depth"
    | "mass"
    | "drop"
    | "run"
    | "slope";

  /** What was measured of the netting. */
  export interface IMesh extends AutoMovieArchetypeFieldGoal.IMesh {
    /**
     * The width of one mesh, metres. `rows` and `columns` are not read then.
     *
     * @exclusiveMinimum 0
     */
    pitch: number;
  }

  /** The goal behind its mouth, metres and counts. */
  export interface IBuild {
    /** The net's meshes down and across. */
    rows: number;
    columns: number;

    /** The height of the net's rear edge above the water. */
    rear: number;

    /**
     * A float's width and height, its middle `out` from the post's middle and
     * `sink` below the water.
     */
    float: { width: number; height: number; out: number; sink: number };

    /** A stay's radius and the rear one's `foot` above the water. */
    stay: { radius: number; foot: number };

    /** A net cord's radius. */
    cord: number;
  }

  /** The stock build. The sizes are estimates that an author can state over. */
  export const BUILD: Readonly<IBuild> = WATER_POLO_GOAL_BUILD;

  /** The author states the pocket's depth and the mass. */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "drop" | "run" | "slope">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<"frame" | "net", string>>>;

    /**
     * The clear pocket behind the mouth, metres.
     *
     * @minimum 0.3
     */
    depth: number;

    /** The floating goal's whole mass, kilograms. */
    mass: number;

    /**
     * `published`, the rules' mouth and bars, when absent; a `specimen` is a goal
     * for a smaller pool, whose `width`, `height` and `bar` the author states.
     */
    sizes?: "published" | "specimen";

    /** Sizes in place of those of `BUILD`. */
    build?: Partial<IBuild>;

    /** What was measured of the netting. Absent, its cords are stiff. */
    mesh?: IMesh;

    /** The model's id, unique in a scene; `waterPoloGoal` when absent. */
    id?: string;
  }

  /** Units of each assembled reference figure. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = WATER_POLO_GOAL_UNITS;
  /** The opening and the bar section the rules fix. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    WATER_POLO_GOAL_BANDS;

  /** Reference depth and mass in metres and kilograms. */
  export const REFERENCE = { depth: 0.55, mass: 35 } as const;

  /** A floating water polo goal as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "drop" | "run" | "slope" | "mass">, PartMeasure>>
    > {
    readonly massKg?: PartMeasure;
    readonly build?: Partial<IBuild>;
    readonly hemEdges?: boolean;
    /** Measured netting hangs from the frame's hems. Absent, the panels stay rigid. */
    readonly mesh?: IMesh;
    readonly colors?: Readonly<Partial<Record<"frame" | "net", string>>>;
  }

  /**
   * Declare a floating water polo goal at the waterline `y = 0` facing `+Z`.
   *
   * Exposes `mouth` and optional hem edge sites.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareWaterPoloGoalPart(params);
  }
}
