import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { EXERCISE_BALL_DRESSES } from "../../internal/ball-equipment/EXERCISE_BALL_DRESSES";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareExerciseBallPart } from "../../internal/gym-parts/declareExerciseBallPart";
import type { IBallTraits } from "../../internal/sport-parts/IBallTraits";
import { EXERCISE_BALL_UNITS } from "../../internal/strength-equipment/EXERCISE_BALL_UNITS";
import { createExerciseBall } from "../../internal/strength-equipment/createExerciseBall";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A ball to sit on, lie over, lift or throw: a stability, medicine or slam ball. */
export namespace AutoMovieArchetypeExerciseBall {
  /**
   * Declares one ball resting on the floor over the origin.
   *
   * Filled with `air` it is a thin shell, as a stability ball is, and `solid` it
   * weighs through and through, as a medicine or slam ball does. A measured
   * `squeeze` lets it sink under a body and a measured `rebound` lets it bounce.
   *
   * Use `detail: "high"` for the raised rings of an inflated ball or the channels of a solid
   * one. A ball with a `squeeze` keeps its plain surface, which gives under a body.
   *
   * @param params The ball's own measures.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeExerciseBall.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeExerciseBall.Affordance,
    AutoMovieArchetypeExerciseBall.Dimension
  > {
    const { detail, ...ball } = params;
    return dressModel(
      createExerciseBall(ball, seed),
      detail,
      EXERCISE_BALL_DRESSES[ball.fill],
    );
  }

  /**
   * The affordance ids:
   *
   * - `grip`: the ball's centre, closed on from any side.
   * - `leftGrip`, `rightGrip`: the same centre for two hands, the left from `+X` and
   *   the right from `-X`.
   * - `top`: the crown, for the feet, the shins, the back or a hand.
   * - `seat`: the crown as a seat, its sitter facing `+Z`.
   */
  export type Affordance = "grip" | "leftGrip" | "rightGrip" | "top" | "seat";

  /** `diameter` in metres and `mass` in kilograms. */
  export type Dimension = "diameter" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = EXERCISE_BALL_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /** One ball. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `exerciseBall` when absent. */
    id?: string;

    /** What fills the ball. */
    fill: "air" | "solid";

    /** Diameter, metres; of a filled ball under no load. */
    diameter: number;

    /** The whole ball, kilograms. */
    mass: number;

    /** What its surface is made of. */
    material: AutoMovieModelMaterial;

    /** How deep the ball sinks under a measured load; rigid when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** A measured drop and the height it comes back to; unknown when absent. */
    rebound?: IRebound;

    /** Flat sRGB swatch. */
    color?: string;
  }

  /** One drop test. */
  export interface IRebound {
    /** Height it falls from, metres. */
    drop: number;

    /** Height it comes back to, metres. */
    rise: number;
  }

  /** Reference stability ball measurements in metres and kilograms. */
  export const REFERENCE = {
    fill: "air",
    diameter: 0.65,
    mass: 1.2,
    material: "plastic",
  } as const;

  /** A ball that is one part, metres and kilograms. */
  export interface IPartParams extends IBallTraits {
    /** What fills the ball; `air`, round which its mass is a skin, when absent. */
    readonly fill?: "air" | "solid";
    readonly diameter?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    /** How deep the ball sinks under a measured load; rigid when absent. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    /** A measured drop and the height it comes back to; sets restitution when restitution is absent. */
    readonly rebound?: IRebound;
  }

  /**
   * Declare a ball to train with as one part that rests with its lowest point on `base`.
   *
   * The sites are those of the ball that {@link create} makes. `seat` begins at the middle of
   * its front edge, half the ball's radius ahead of the crown. A `squeeze` lets it give under
   * a body, and a `rebound` sets its restitution. A squeezed ball has a plain surface
   * unless the author supplies a `drawing`.
   *
   * @param params What fills it and the sizes; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareExerciseBallPart(params);
  }
}
