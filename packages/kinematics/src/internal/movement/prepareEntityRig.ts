import { AutoMovieGeometryKinematicsOperations as Geometry } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieEntity,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieMotionPose as Pose,
} from "@automovie/interface";

export function prepareEntityRig(
  entity: IAutoMovieEntity,
  driven: ReadonlySet<string>,
) {
  const joints = new Map(
    entity.rig.bones.map(({ bone, joint }) => [bone, joint]),
  );
  const leaders = new Set<string>();
  for (const id of driven) {
    let name = id;
    for (;;) {
      if (leaders.has(name)) return null;
      leaders.add(name);
      const joint = joints.get(name);
      if (!joint || joint.type === "fixed" || joint.type === "spherical")
        return null;
      if (!joint.coupling) break;
      if (!joint.coupling.reversible) return null;
      name = joint.coupling.leader;
    }
  }
  let prepared: IAutoMovieEntity.IPrepared;
  try {
    prepared = Geometry.prepareEntity(entity);
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
  // Resolve interlocks and couplings even without scalar spatial demand.
  // Keep only independent coordinates in the published pose. A derived value
  // submitted again as a drive would conflict with its own leader.
  const validate = prepared.links!(
    entity.effectors.flatMap((effector) => effector.chain),
  );
  function admits(pose: Pose): boolean {
    try {
      validate(pose);
      return true;
    } catch (error) {
      if (error instanceof RangeError) return false;
      throw error;
    }
  }
  function frame(
    pose: Pose,
    type: Parameters<Moved.IBody["frame"]>[0],
    id: string,
  ): Frame | null {
    const placed: IAutoMovieEntity.IPosed = prepared.pose(pose);
    const table = type === "site"
      ? placed.sites
      : type === "link"
        ? placed.links
        : placed.effectors;
    return Object.hasOwn(table, id) ? table[id]! : null;
  }
  return { prepared, frame, admits };
}
