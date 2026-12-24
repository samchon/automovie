import { AutoMovieGeometryRigidTransform as R } from "@automovie/geometry";
import type {
  AutoMovieSkinJoint,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieModelProducts,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";

export function registeredSkinJoints(
  rig: IRegisteredHumanSkinRig,
  prepared: Pick<IAutoMovieHumanPreparedSkin, "restBones" | "skeleton">,
  palette: readonly AutoMovieSkinJoint[],
): IAutoMovieModelProducts.IBindJoint[] {
  const bindings: Map<AutoMovieSkinJoint, IAutoMovieModelProducts.IBindJoint> = new Map(
    rig.bindings,
  );
  const world: Map<AutoMovieSkinJoint, IAutoMovieRigidTransform> = new Map();
  for (const entry of prepared.restBones) world.set(entry.bone, R.bone(entry));
  // Helper rest transforms are relative to the native carrier or an earlier
  // helper. Roll origins lie along their segment and lid origins at the eye.
  for (const { bone, parent, rest } of prepared.skeleton.helpers ?? []) {
    const frame: IAutoMovieRigidTransform | undefined = world.get(parent);
    const ancestor: IAutoMovieModelProducts.IBindJoint | undefined = bindings.get(
      parent,
    );
    if (!frame || !ancestor)
      throw new Error(`Unknown parent ${parent} of ${bone}.`);
    const transform: IAutoMovieRigidTransform = R.prepareCompose(frame)({
      position: rest.translation,
      rotation: rest.rotation,
    });
    world.set(bone, transform);
    bindings.set(bone, {
      joint: bone,
      pivot: bone === "leftUpperLid" || bone === "leftLowerLid"
        ? "leftEye"
        : bone === "rightUpperLid" || bone === "rightLowerLid"
          ? "rightEye"
          : ancestor.pivot,
      inverseBind: R.inverse(transform),
    });
  }
  return palette.map(
    (joint: AutoMovieSkinJoint): IAutoMovieModelProducts.IBindJoint => {
      const entry: IAutoMovieModelProducts.IBindJoint | undefined = bindings.get(
        joint,
      );
      if (!entry) throw new Error(`No native bind for palette joint ${joint}.`);
      return entry;
    },
  );
}
