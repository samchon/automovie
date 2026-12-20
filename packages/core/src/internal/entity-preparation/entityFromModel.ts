import {
  AutoMovieGeometryHumanoidRomOperations,
  AutoMovieGeometryKinematicsOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieArticulatedRig,
  IAutoMovieBone,
  IAutoMovieEntity,
  IAutoMovieLinkBody,
  IAutoMovieModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { IDENTITY_TRANSFORM } from "../keyframes/motion-sampling/IDENTITY_TRANSFORM";

import { humanoidLimit } from "./humanoidLimit";
import { lowerArticulations } from "./lowerArticulations";
import { lowerContacts } from "./lowerContacts";
import type { ILoweredContacts } from "./ILoweredContacts";
import type { ILoweredJoint } from "./ILoweredJoint";

const DEFAULT_HUMANOID_ROM = AutoMovieGeometryHumanoidRomOperations.DEFAULT_HUMANOID_ROM;
const DEFAULT_JOINT_AXES = AutoMovieGeometryKinematicsOperations.DEFAULT_JOINT_AXES;
const HUMANOID_JOINT_AXES = AutoMovieGeometryKinematicsOperations.HUMANOID_JOINT_AXES;

export function entityFromModel(model: IAutoMovieModel): IAutoMovieEntity {
  if (model.entity !== undefined) return model.entity;
  const bones: IAutoMovieArticulatedRig.IBone[] = [];
  const bodies: IAutoMovieLinkBody[] = [];
  const root: string =
    model.skeleton === null
      ? "root"
      : model.skeleton.bones.find(
          (bone: IAutoMovieBone): boolean => bone.parent === null,
        )!.bone;
  if (model.skeleton === null)
    bones.push({
      bone: root,
      parent: null,
      rest: IDENTITY_TRANSFORM,
      joint: { type: "fixed" },
    });
  else
    for (const bone of model.skeleton.bones)
      bones.push({
        bone: bone.bone,
        parent: bone.parent,
        rest: bone.rest,
        joint: {
          type: "spherical",
          axes:
            bone.axes ??
            HUMANOID_JOINT_AXES[bone.bone] ??
            DEFAULT_JOINT_AXES,
          limit: humanoidLimit(
            bone.constraint ?? DEFAULT_HUMANOID_ROM[bone.bone],
          ),
        },
      });
  const affordances: readonly IAutoMovieAffordance[] = model.affordances ?? [];
  const joints: ILoweredJoint[] = lowerArticulations(affordances);
  const lowered: ILoweredContacts = lowerContacts(
    { link: root, frame: IDENTITY_TRANSFORM },
    joints,
    affordances.map((affordance: IAutoMovieAffordance) => [
      affordance,
      affordance.rides,
    ]),
  );
  bones.push(...lowered.bones);
  const carriers: ReadonlyMap<string, readonly string[]> = new Map(
    affordances.map(({ id, parts }: IAutoMovieAffordance) => [id, parts ?? []]),
  );
  // Parents before children, as their links stand.
  for (const { bone } of lowered.bones) {
    const parts: readonly string[] = carriers.get(bone) ?? [];
    if (parts.length !== 0)
      bodies.push({
        link: bone,
        body: { mass: 0, centerOfMass: null },
        shapes: [],
        parts: [...parts],
      });
  }
  const carried: readonly string[] = bodies.flatMap(
    (body: IAutoMovieLinkBody): string[] => body.parts,
  );
  const rootParts: string[] = model.parts
    .filter(
      (part: IAutoMovieModelPart): boolean =>
        part.attachedBone === null &&
        (part.geometry.type !== "mesh" ||
          part.geometry.mesh.partSkin === undefined) &&
        !carried.includes(part.id),
    )
    .map((part: IAutoMovieModelPart): string => part.id);
  if (model.body !== null || rootParts.length !== 0)
    bodies.unshift({
      link: root,
      body: model.body ?? { mass: 0, centerOfMass: null },
      shapes: [],
      parts: rootParts,
    });
  return {
    id: model.id,
    profile: model.skeleton === null ? null : "humanoid",
    rig: { id: model.skeleton?.id ?? model.id, bones },
    bodies,
    sites: lowered.sites,
    slots: lowered.slots,
    effectors: [],
  };
}
