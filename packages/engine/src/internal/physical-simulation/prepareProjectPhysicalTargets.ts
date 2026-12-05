import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalProfile,
  IAutoMovieProjectPhysicalTargets,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";

/**
 * Prepare the conversion of authored placements into the declared fixed-pivot
 * physical tree. It preserves root placement and requested parent-relative
 * rotations, projects every native angular coordinate, then reconstructs
 * coincident anchors in parent order. It reports the largest translation and
 * angular adjustment so an author can detect a physical approximation that
 * changes the intended pose. This operates on motor goals only, never on a
 * simulated or displayed frame.
 */
export function prepareProjectPhysicalTargets(
  profile: IAutoMoviePhysicalProfile,
): (
  authored: Readonly<Record<string, IAutoMovieRigidTransform>>,
) => IAutoMovieProjectPhysicalTargets.IResult {
  const children: string[] = profile.joints.map(
    (joint: IAutoMoviePhysicalJoint): string => joint.child,
  );
  const roots: string[] = profile.segments
    .map(({ bone }): string => bone)
    .filter((bone: string): boolean => !children.includes(bone));
  // The joints in the order their parents are placed: pass after pass over the
  // declared ones, a joint following its parent within the pass it is placed in.
  const placed: string[] = [...roots];
  const order: IPlacedJoint[] = [];
  let pending: IAutoMoviePhysicalJoint[] = [...profile.joints];
  for (let before: number = -1; before !== pending.length; ) {
    before = pending.length;
    const waiting: IAutoMoviePhysicalJoint[] = [];
    for (const joint of pending)
      if (placed.includes(joint.parent)) {
        placed.push(joint.child);
        order.push({
          joint,
          project: AutoMovieEnginePhysics.prepareProjectPhysicalJointRotation(
            joint,
          ),
          inverse: AutoMovieEngineQuaternion.inverse(joint.childFrame.rotation),
        });
      } else waiting.push(joint);
    pending = waiting;
  }
  const unreachable: boolean = pending.length !== 0;
  return (
    authored: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ): IAutoMovieProjectPhysicalTargets.IResult => {
    const targets: Record<string, IAutoMovieRigidTransform> = Object.create(
      null,
    );
    for (const bone of roots) targets[bone] = structuredClone(authored[bone]!);
    let skipped: boolean = unreachable;
    let maximumTranslation: number = 0;
    let maximumRotation: number = 0;
    for (const { joint, inverse, project } of order) {
      const parent: IAutoMovieRigidTransform | undefined =
        targets[joint.parent];
      if (!parent) {
        skipped = true;
        continue;
      }
      const originalParent: IAutoMovieRigidTransform = authored[joint.parent]!;
      const originalChild: IAutoMovieRigidTransform = authored[joint.child]!;
      if (!originalParent || !originalChild)
        throw new Error(`Missing physical target at ${joint.id}`);
      const original: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(
            AutoMovieEngineQuaternion.multiply(
              originalParent.rotation,
              joint.parentFrame.rotation,
            ),
          ),
          AutoMovieEngineQuaternion.multiply(
            originalChild.rotation,
            joint.childFrame.rotation,
          ),
        );
      const relative: IAutoMovieRigidTransform["rotation"] =
        project(original);
      const rotation: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.multiply(
              parent.rotation,
              joint.parentFrame.rotation,
            ),
            relative,
          ),
          inverse,
        );
      const position: IAutoMovieRigidTransform["position"] =
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineVector3.add(
            parent.position,
            AutoMovieEngineQuaternion.rotateVector(
              parent.rotation,
              joint.parentFrame.position,
            ),
          ),
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            joint.childFrame.position,
          ),
        );
      targets[joint.child] = { position, rotation };
      maximumTranslation = Math.max(
        maximumTranslation,
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(position, originalChild.position),
        ),
      );
      const delta: IAutoMovieRigidTransform["rotation"] =
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(originalChild.rotation),
          rotation,
        );
      maximumRotation = Math.max(
        maximumRotation,
        2 *
          Math.atan2(Math.hypot(delta.x, delta.y, delta.z), Math.abs(delta.w)),
      );
    }
    if (skipped)
      throw new Error("Physical target tree has no reachable parent");
    return { targets, maximumTranslation, maximumRotation };
  };
}

/**
 * One joint in placing order, with its child frame's inverse rotation.
 */
interface IPlacedJoint {
  joint: IAutoMoviePhysicalJoint;
  project: (rotation: IAutoMovieRigidTransform["rotation"]) => IAutoMovieRigidTransform["rotation"];
  inverse: IAutoMovieRigidTransform["rotation"];
}
