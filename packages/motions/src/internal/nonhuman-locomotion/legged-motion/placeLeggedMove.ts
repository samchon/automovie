import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionLegged,
} from "@automovie/interface";

import type { IMotionPoseProjection } from "../../motion-compiler/IMotionPoseProjection";
import type { ILeggedMovePreparation } from "../ILeggedMovePreparation";
import type { ILeggedPlanAdmitted } from "../ILeggedPlanAdmitted";
import type { ILeggedRefusal } from "../ILeggedRefusal";
import { planLeggedPose } from "../leggedPose-operations/planLeggedPose";
import { type ILeggedTableReading } from "../leggedTable-operations/ILeggedTableReading";

/**
 * Fit a rig and its support after timing the footfalls. The original caller
 * passes one record for both inputs. An owned timing plan can bind a new
 * support without repeating table preparation or scheduling another stride.
 */
export function placeLeggedMove<
  Gait extends string,
  Effector extends string,
  Link extends string,
>(
  timing: IAutoMovieMotionLegged.IProps<Gait, Effector, string>,
  props: Pick<
    IAutoMovieMotionLegged.IMove<Gait, Effector, Link, string>,
    "entity" | "neck" | "ground" | "lean" | "tail"
  >,
  reading: ILeggedTableReading<Gait, Effector>,
  planned: ILeggedPlanAdmitted<Gait, Effector> | ILeggedRefusal,
  receive?: (projection: IMotionPoseProjection<Link>) => void,
): ILeggedMovePreparation<Gait, Effector, Link> {
  if (!planned.success) return planned;
  let prepared: IAutoMovieEntity.IPrepared<Link, string>;
  try {
    prepared = AutoMovieCoreEntity.prepare(props.entity);
  } catch (error) {
    return {
      success: false,
      axis: "entity",
      value: props.entity.id,
      feasible: null,
      reason: error instanceof Error ? error.message : String(error),
      fix: "give an entity the engine admits",
    };
  }
  const posed:
    | IAutoMovieMotionEntityPlan<Link>
    | ILeggedRefusal = planLeggedPose(
      {
        reading,
        footfalls: planned.value,
        trajectory: timing.trajectory,
        entity: props.entity,
        prepared,
        neck: props.neck,
        ground: props.ground,
        withers: timing.body.withers,
        lean: props.lean ?? false,
        tail: props.tail,
      },
      receive,
    );
  if ("success" in posed) return posed;
  return { success: true, footfalls: planned.value, plan: posed };
}
