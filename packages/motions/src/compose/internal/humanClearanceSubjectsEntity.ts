import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanClearanceSubjectsLaid } from "./IHumanClearanceSubjectsLaid";
import { HumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { humanColliderBones } from "../../posture/internal/humanColliderBones";
import { humanClearanceSubjectsPerformerOf } from "./humanClearanceSubjectsPerformerOf";
import { humanClearanceSubjectsPropOf } from "./humanClearanceSubjectsPropOf";

/*
 * Another entity's colliders at a film second: a performer's posed body, or a
 * prop's shapes at its frame, one external segment per shape. A read is refused
 * for an entity with none.
 */
export function prepareHumanClearanceSubjectsEntity(
  context: IAutoMovieMotionHumanActionContext,
  id: string,
): (t: number) => IHumanClearanceSubjectsLaid {
  return (t: number): IHumanClearanceSubjectsLaid => {
    // The performer and the prop are asked for at the read, where a demand or
    // a refusal stands.
    const performer: IAutoMovieMotionHumanPerformerReader | undefined =
      humanClearanceSubjectsPerformerOf(context, id);
    if (performer !== undefined)
      return {
        clear: HumanColliderPlacement(
          performer.body,
          performer.bones(t, humanColliderBones(performer.body)),
        ),
        external: [],
      };
    const prop: IAutoMovieMotionHumanPropReader | undefined =
      humanClearanceSubjectsPropOf(context, id);
    const snapshot: IAutoMovieMotionHumanPropReader.ISnapshot | undefined =
      prop?.snapshot?.(t);
    const shapes: readonly IAutoMoviePhysicalShape[] | undefined =
      snapshot?.posed.shapes ?? prop?.prop.shapes;
    if (prop === undefined || shapes === undefined || shapes.length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: "subjects",
        value: id,
        reason: `${id} has no colliders the performance places, so no clearance to it can be measured`,
        fix: "name a performer, or a prop that declares collider shapes",
      });
    const pose: IAutoMovieRigidTransform = snapshot?.frame ?? prop.frame(t);
    return {
      clear: [],
      external: shapes.map(
        (
          shape: IAutoMoviePhysicalShape,
        ): IAutoMovieMotionHumanColliders.IExternal => ({
          subject: id,
          part: shape.id,
          pose,
          shapes: [shape],
        }),
      ),
    };
  };
}
