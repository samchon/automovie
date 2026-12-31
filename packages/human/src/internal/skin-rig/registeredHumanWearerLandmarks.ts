import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRegisteredHumanSkinRig } from "./IRegisteredHumanSkinRig";

/**
 * Keep every measured centre in the neutral garment surface. Several
 * stations can move on one channel without standing at its pivot.
 *
 * List the existing motion carriers in skeleton order, then the remaining
 * native joints. Only aliases of the same inverse bind share a frame.
 */
export function registeredHumanWearerLandmarks(
  rig: IRegisteredHumanSkinRig,
): Required<Pick<IAutoMovieGarmentWearer, "joints" | "frames">> {
  const names: Set<string> = new Set(
    rig.skeleton.bones.map(({ bone }) => bone),
  );
  for (const name of rig.jointPositions.keys()) names.add(name);
  const joints: Record<string, IAutoMovieVector3> = {};
  const frames: Record<string, IAutoMovieRigidTransform> = {};
  const placed: Map<IAutoMovieRigidTransform, IAutoMovieRigidTransform> = new Map();
  for (const name of names) {
    const [x, y, z] = rig.jointPositions.get(name)!;
    joints[name] = { x, y, z };
    const { inverseBind } = rig.bindings.get(name)!;
    let frame: IAutoMovieRigidTransform | undefined = placed.get(inverseBind);
    if (!frame) {
      frame = AutoMovieGeometryRigidTransform.inverse(inverseBind);
      placed.set(inverseBind, frame);
    }
    frames[name] = frame;
  }
  return { joints, frames };
}
