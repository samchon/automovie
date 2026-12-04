import { AutoMovieEngineConvexFracture, type IAutoMovieEngineRefusal } from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";

/**
 * Replace a convex set prop with its prepared pieces at a film cue.
 *
 * Supply the hull in the entity's model frame. The pieces appear at the
 * source's displayed placement at `time` and keep that world placement.
 * Keep the intact prop visible while the replacement reader returns null.
 *
 * @param props The rigid entity plan, the cue and the ordered local sites.
 * @returns The placed replacement or a typed cue, entity or geometry refusal.
 * @see AutoMovieEngineConvexFracture.partition
 * @evidence contracts/development/common.md#meaningful-documentation The signature and cue document the source frame, time and intact boundary.
 * @evidence contracts/development/implementation.md#principled-implementation The Engine partitions the convex hull in model metres; its site order and pieces are unchanged by one rigid world transform.
 * @evidence contracts/development/implementation.md#efficient-algorithms Preparation partitions once and samples the source once. The time reader only selects the captured replacement.
 */
export function fracture<Link extends string>(
  props: AutoMovieMotionProp.IFracture<Link>,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieMotionProp.IFracturePlan>
  | IAutoMovieEngineRefusal<"time" | "entity" | "geometry"> {
  const { source, time, geometry }: AutoMovieMotionProp.IFracture<Link> = props;
  if (!Number.isFinite(time) || time < source.start || time > source.end)
    return {
      success: false,
      type: "time",
      axis: "time",
      value: time,
      feasible: {
        type: "range",
        minimum: source.start,
        maximum: source.end === Infinity ? null : source.end,
        unit: "s",
      },
      fix: "Give a finite film second within the source plan.",
    };
  const bones: IAutoMovieEntity<Link>["rig"]["bones"] =
    source.entity.rig.bones;
  if (
    bones.length !== 1 ||
    bones[0]!.parent !== null ||
    bones[0]!.joint.type !== "fixed"
  )
    return {
      success: false,
      type: "entity",
      axis: "source.entity.rig",
      value: bones.length,
      feasible: null,
      fix: "Use an entity with one fixed root link.",
    };
  if (geometry.sites.length < 2)
    return {
      success: false,
      type: "geometry",
      axis: "geometry.sites",
      value: geometry.sites.length,
      feasible: { type: "range", minimum: 2, maximum: null, unit: "" },
      fix: "Give at least two distinct sites on or inside the hull.",
    };
  let shards: readonly AutoMovieEngineConvexFracture.IShard[];
  try {
    shards = AutoMovieEngineConvexFracture.partition(
      geometry.corners,
      geometry.sites,
    );
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return {
      success: false,
      type: "geometry",
      axis: "geometry",
      value: geometry.corners.length,
      feasible: null,
      fix: error.message,
    };
  }
  const { position, rotation }: IAutoMovieRigidTransform =
    source.pose(time).root;
  const placed: AutoMovieMotionProp.IFracturePlacement = {
    frame: { position: { ...position }, rotation: { ...rotation } },
    shards,
  };
  return {
    success: true,
    value: {
      instant: { name: "fracture", time },
      at: (t: number): AutoMovieMotionProp.IFracturePlacement | null => (t < time ? null : placed),
    },
  };
}
