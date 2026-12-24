import type { IAutoMovieConstraintError, IAutoMovieResult } from "../errors";
import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieAffordance } from "../model/IAutoMovieAffordance";
import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieModelPart } from "../model/IAutoMovieModelPart";
import type { IAutoMovieMotionEntityPlan } from "../motion/entity/prop/IAutoMovieMotionEntityPlan";

/** Bind a scene product to its compiled entity motion. */
export interface IAutoMovieCompilerEntityDraw {
  /** Prepare link ancestry and rest offsets once for arbitrary seeks. */
  prepareEntityDraw<Link extends string>(
    model: IAutoMovieModel,
    plan: IAutoMovieMotionEntityPlan<Link>,
  ): IAutoMovieResult<IAutoMovieCompilerEntityDraw.IReader, IAutoMovieConstraintError, null>;
}

export namespace IAutoMovieCompilerEntityDraw {
  export interface IReader {
    /** Film seconds, with the plan's endpoint holds outside the interval. */
    readonly start: number;
    readonly end: number;
    readonly instants: readonly IAutoMovieMotionEntityPlan.IInstant[];
    /** All parts assigned to links, including rigid groups. */
    readonly linkParts: readonly string[];
    /** Parts moved by a joint on their path to the root, in model order. */
    readonly drivenParts: readonly string[];
    /** Both sides share the entity plan's continuous pose. Invalid times or joint values refuse. */
    read(
      filmSecond: number,
      side?: "left" | "right",
    ): IAutoMovieResult<ISample, IAutoMovieConstraintError, null>;
  }

  export interface ISample {
    /** Placement of the model origin in world metres. */
    readonly root: IAutoMovieRigidTransform;
    /** Model-local placements in rest model order, retaining scale. */
    readonly parts: readonly IAutoMovieModelPart[];
    /** Model-local sites, including uncarried sites at rest. */
    readonly affordances: readonly IAutoMovieAffordance[];
  }
}
