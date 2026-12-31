import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";

/**
 * List how each joint of a palette binds.
 *
 * A link without a native bind, such as a roll or a lid, binds where it rests
 * and pivots where its parent does. The lids pivot at their eye.
 */
export function registeredSkinJoints(
  rig: IRegisteredHumanSkinRig,
  prepared: Pick<IAutoMovieHumanPreparedSkin, "restBones">,
  palette: readonly string[],
): IAutoMovieModelProducts.IBindJoint[] {
  const bindings: Map<string, IAutoMovieModelProducts.IBindJoint> = new Map(
    rig.bindings,
  );
  for (const entry of prepared.restBones) {
    const { bone, parent } = entry;
    if (!parent || bindings.has(bone)) continue;
    const ancestor: IAutoMovieModelProducts.IBindJoint | undefined = bindings.get(
      parent,
    );
    if (!ancestor) throw new Error(`Unknown parent ${parent} of ${bone}.`);
    const row = HUMAN_JOINT_TABLE.get(bone);
    bindings.set(bone, {
      joint: bone,
      pivot: (row?.part === "UpperLid" || row?.part === "LowerLid") && row.parent !== null
        ? (row.parent as AutoMovieHumanJointName)
        : ancestor.pivot,
      inverseBind: AutoMovieGeometryRigidTransform.inverse(AutoMovieGeometryRigidTransform.bone(entry)),
    });
  }
  return palette.map((joint: string): IAutoMovieModelProducts.IBindJoint => {
    const entry: IAutoMovieModelProducts.IBindJoint | undefined = bindings.get(
      joint,
    );
    if (!entry) throw new Error(`No native bind for palette joint ${joint}.`);
    return entry;
  });
}
