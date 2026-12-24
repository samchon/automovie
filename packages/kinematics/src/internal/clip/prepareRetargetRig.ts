import {
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryHumanoidJointAxes,
  AutoMovieGeometryRomTolerance,
  AutoMovieGeometryKinematicsJointRotation as Joint,
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanDefaultHumanoidRom,
  AutoMovieHumanoidRestFrame,
} from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBone,
  IAutoMovieHumanoidRigCharacterization,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieProfileBinding,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IRetargetRig } from "./IRetargetRig";

export function prepareRetargetRig(
  skeleton: IAutoMovieSkeleton,
  binding?: IAutoMovieProfileBinding,
  axes?: IAutoMovieHumanoidRigCharacterization["jointAxes"],
  rest?: IAutoMovieHumanoidRigCharacterization["restFrames"],
  absent: ReadonlySet<Bone> = new Set(),
): IRetargetRig | null {
  const description: IAutoMovieHumanoidRigCharacterization = {
    skeleton: skeleton.id,
    boneMap: {},
    jointAxes: {},
    restFrames: {},
    height: 0,
  };
  const bind: Map<Bone, IAutoMovieRigidTransform> = new Map();
  const compose: Map<Bone, Joint.IComposer> = new Map();
  const angles: Map<Bone, ReturnType<typeof Joint.prepareDecomposeJointRotation>> = new Map();
  const scans = new Map<Bone, ReturnType<typeof Rom.prepareScanJointRom>>();
  const limits = new Map<Bone, IAutoMovieJointConstraint>();
  const ordered: IAutoMovieBone[] = [];
  const remaining: Set<IAutoMovieBone> = new Set(skeleton.bones);
  const names: Set<string> = new Set();
  while (remaining.size) {
    const count: number = remaining.size;
    for (const item of remaining) {
      const { bone, parent } = item;
      if ((bone === "hips") !== (parent === null)) return null;
      if (parent !== null && !bind.has(parent)) continue;
      const name: string = binding?.boneMap[bone] ?? bone;
      if (bind.has(bone) || names.has(name) || !name.trim()) return null;
      names.add(name);
      const local: IAutoMovieRigidTransform = {
        position: item.rest.translation,
        rotation: item.rest.rotation,
      };
      bind.set(
        bone,
        parent === null ? local : Rigid.prepareCompose(bind.get(parent)!)(local),
      );
      const axis: IAutoMovieJointAxes = item.axes ??
        (axes ??
          AutoMovieGeometryHumanoidJointAxes)[bone] ?? AutoMovieGeometryDefaultJointAxes;
      if (K.validateClinicalJointAxesBasis(axis, bone).length) return null;
      const basis: IAutoMovieJointAxes = K.normalizeClinicalJointAxes(
        axis,
        bone,
      );
      const frame: IAutoMovieRestFrame | undefined = (rest ??
        AutoMovieHumanoidRestFrame)[bone];
      if (
        frame &&
        Object.values(frame).some((axis) => axis && Math.abs(axis.sign) !== 1)
      )
        return null;
      const constraint: IAutoMovieJointConstraint | null = item.constraint ??
        AutoMovieHumanDefaultHumanoidRom[bone] ??
        null;
      description.boneMap[bone] = name;
      description.jointAxes[bone] = basis;
      if (frame) description.restFrames[bone] = frame;
      compose.set(bone, Joint.prepareJointToQuaternionOnBasis(basis, frame));
      angles.set(
        bone,
        Joint.prepareDecomposeJointRotation(basis, frame, { bone, constraint }),
      );
      if (constraint) {
        limits.set(bone, constraint);
        scans.set(
          bone,
          Rom.prepareScanJointRom(
            bone,
            constraint,
            constraint.swingTwist
              ? {
                  axes: basis,
                  frame,
                  swing: K.swingTwistBasisOf(basis),
                  region: K.prepareSwingTwistRegion(constraint, {
                    axes: basis,
                    frame,
                  }),
                }
              : undefined,
          ),
        );
      }
      ordered.push(item);
      remaining.delete(item);
    }
    if (remaining.size === count) return null;
  }
  let floor: number = Infinity;
  let top: number = -Infinity;
  for (const transform of bind.values()) {
    floor = Math.min(floor, transform.position.y);
    top = Math.max(top, transform.position.y);
  }
  const hips: number | undefined = bind.get("hips")?.position.y;
  // Reject degenerate or binary64-overflowing skeleton height span.
  if (
    hips === undefined ||
    Math3.overflowsBinary64(top - floor) ||
    top - floor <= 1e-6
  )
    return null;
  description.height = top - floor;
  // VRMC_vrm_animation-1.0, how_to_transform_human_pose.md, "When the target
  // model has few bones" (94e82dd346). Multiply turns in rest-world space
  // parent first, then express the result in each surviving child's basis.
  const links = ordered.filter(({ bone, parent }) =>
    absent.has(bone) || (parent !== null && absent.has(parent))).map((
      { bone, parent },
    ) => {
    const world = bind.get(bone)!.rotation;
    return { bone, parent, world, inverse: Q.inverse(world) };
  });
  function fold(joints: IAutoMovieJointPose[]): IAutoMovieJointPose[] {
    if (!links.length) return joints;
    const rows = new Map(joints.map((joint) => [joint.bone, joint]));
    const turns = new Map<Bone, IAutoMovieQuaternion>();
    for (const { bone, parent, world, inverse } of links) {
      const joint = rows.get(bone);
      const above = parent === null ? undefined : turns.get(parent);
      const own = joint
        ? Q.multiply(Q.multiply(world, compose.get(bone)!(joint)), inverse)
        : Q.identity();
      const turn = above ? Q.multiply(above, own) : own;
      if (absent.has(bone)) {
        turns.set(bone, turn);
        rows.delete(bone);
      } else {
        const rotation = Q.multiply(Q.multiply(inverse, turn), world);
        rows.set(bone, { bone, ...angles.get(bone)!(rotation) });
      }
    }
    return [...rows.values()];
  }
  function frames(pose: IAutoMoviePose): Map<Bone, IAutoMovieRigidTransform> {
    const output: Map<Bone, IAutoMovieRigidTransform> = new Map();
    const joints: Map<Bone, IAutoMovieJointPose> = new Map();
    for (let i = 0; i < pose.joints.length; ++i) {
      const joint = pose.joints[i]!;
      joints.set(joint.bone, joint);
    }
    const root: IAutoMovieRigidTransform | null = pose.root
      ? { position: pose.root.translation, rotation: pose.root.rotation }
      : null;
    for (let i = 0; i < ordered.length; ++i) {
      const item = ordered[i]!;
      const { bone, parent } = item;
      const base: IAutoMovieRigidTransform | null = parent === null
        ? root
        : output.get(parent)!;
      const joint: IAutoMovieJointPose | undefined = joints.get(bone);
      const localRot = joint
        ? Q.multiply(item.rest.rotation, compose.get(bone)!(joint))
        : item.rest.rotation;
      output.set(
        bone,
        base
          ? {
              position: V.add(
                base.position,
                Q.rotateVector(base.rotation, item.rest.translation),
              ),
              rotation: Q.multiply(base.rotation, localRot),
            }
          : { position: item.rest.translation, rotation: localRot },
      );
    }
    return output;
  }
  return {
    description, floor, hips: hips - Math.min(0, floor), frames,
    topology: K.indexSkeletonTopology(skeleton), fold,
    admit(joint, path, errors) {
      const bone = joint.bone;
      scans.get(bone)?.(joint, (axis, value, overshoot) => {
        if (overshoot <= AutoMovieGeometryRomTolerance) return;
        const fixed = (axis === "twist" || axis === "flexion" || axis === "abduction") &&
          limits.get(bone)![axis] === null;
        errors.push({
          kind: "rom", domain: "constraint", severity: "error", path: path + "." + axis, value, overshoot,
          reason: fixed ? bone + " does not move in " + axis : bone + " exceeds its " + axis + " limit",
          expected: "A joint rotation inside the rig's range",
          fix: "Adjust the authored rotation or the rig's joint limits.",
        });
      });
    },
  };
}
