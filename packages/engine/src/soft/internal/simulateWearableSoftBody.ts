import {
  AutoMovieHumanoidBone,
  IAutoMovieQuaternion,
  type IAutoMovieResolvedBone,
  type IAutoMovieSimulateWearableSoftBody,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftAnchorBinding,
  type IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftCollider,
  type IAutoMovieSoftColliderBodyCapsule,
  type IAutoMovieSoftNodeTransform,
  IAutoMovieSoftSkin,
  IAutoMovieVector3,
  type IAutoMovieWearableSoftActorPose,
  type IAutoMovieWearableSoftFrame,
  type IAutoMovieWearableSoftResult,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { simulateSoftBodyWithBoundaries } from "./simulateSoftBodyWithBoundaries";

/*
 * Resolve admitted node/bone moving anchors, body capsules and the skin actor's
 * bones from complete absolute primary-motion snapshots, then replay cloth.
 * This exported resolver currently has portable test consumers and no
 * production/viewer live host.
 */
export function simulateWearableSoftBody(
  props: IAutoMovieSimulateWearableSoftBody.IProps,
): IAutoMovieWearableSoftResult {
  assertAdmission(props.subjectIndex, props.maxSubjects);
  if (props.step < 0)
    throw new Error("wearable soft step must be a non-negative integer");
  if (props.frames.length !== props.step + 1)
    throw new Error(
      `wearable soft solve needs primary-motion frames 0 through ${props.step}`,
    );

  const movingAnchors: IAutoMovieSoftAnchor[] = props.domain.anchors.filter(
    (anchor: IAutoMovieSoftAnchor): boolean => anchor.binding !== undefined,
  );
  const bodyCapsules: IAutoMovieSoftColliderBodyCapsule[] =
    props.domain.colliders.flatMap(
      (
        collider: IAutoMovieSoftCollider,
      ): IAutoMovieSoftColliderBodyCapsule[] =>
        collider.kind === "body-capsule" ? [collider] : [],
    );
  const skin: IAutoMovieSoftSkin | null = props.domain.skin ?? null;
  const skinBones: AutoMovieHumanoidBone[] =
    skin === null
      ? []
      : [
          ...new Set(
            skin.particles.flatMap(
              (entry: IAutoMovieSoftSkin.IParticle): AutoMovieHumanoidBone[] =>
                entry.weights.map(
                  (weight: IAutoMovieSoftSkin.IWeight): AutoMovieHumanoidBone =>
                    weight.bone,
                ),
            ),
          ),
        ];
  if (movingAnchors.length === 0 && bodyCapsules.length === 0 && skin === null)
    throw new Error(
      `soft body "${props.domain.id}" declares no moving boundary; use the static solver`,
    );

  const boundaries: IAutoMovieSoftBodyBoundarySample[] = props.frames.map(
    (
      frame: IAutoMovieWearableSoftFrame,
      index: number,
    ): IAutoMovieSoftBodyBoundarySample => {
      if (frame.step !== index)
        throw new Error(
          `wearable soft frame[${index}] must name absolute step ${index}`,
        );
      const nodes: ReadonlyMap<string, IAutoMovieSoftNodeTransform> = keyed(
        frame.nodes,
        (node: IAutoMovieSoftNodeTransform): string => node.node,
        "node",
        index,
      );
      const actors: ReadonlyMap<string, IAutoMovieWearableSoftActorPose> =
        keyed(
          frame.actors,
          (actor: IAutoMovieWearableSoftActorPose): string => actor.actor,
          "actor",
          index,
        );
      return {
        step: index,
        anchors: movingAnchors.map(
          (
            anchor: IAutoMovieSoftAnchor,
          ): { particle: number; position: IAutoMovieVector3 } => {
            const binding: IAutoMovieSoftAnchorBinding = anchor.binding!;
            if (binding.kind === "node") {
              const node: IAutoMovieSoftNodeTransform | undefined = nodes.get(
                binding.node,
              );
              if (node === undefined)
                throw new Error(
                  `wearable soft frame[${index}] is missing node "${binding.node}"`,
                );
              return {
                particle: anchor.particle,
                position: resolveLocalPoint(
                  node.worldPosition,
                  node.worldRotation,
                  binding.offset,
                ),
              };
            }
            const actor: IAutoMovieWearableSoftActorPose | undefined =
              actors.get(binding.actor);
            if (actor === undefined)
              throw new Error(
                `wearable soft frame[${index}] is missing actor "${binding.actor}"`,
              );
            const bone: IAutoMovieResolvedBone = resolvedBone(
              actor.bones,
              binding.bone,
              index,
            );
            return {
              particle: anchor.particle,
              position: resolveLocalPoint(
                bone.worldPosition,
                bone.worldRotation,
                binding.offset,
              ),
            };
          },
        ),
        capsules: bodyCapsules.map(
          (
            collider: IAutoMovieSoftColliderBodyCapsule,
          ): {
            id: string;
            from: { x: number; y: number; z: number };
            to: { x: number; y: number; z: number };
            radius: number;
          } => {
            const actor: IAutoMovieWearableSoftActorPose | undefined =
              actors.get(collider.actor);
            if (actor === undefined)
              throw new Error(
                `wearable soft frame[${index}] is missing capsule actor "${collider.actor}"`,
              );
            return {
              id: collider.id,
              from: {
                ...resolvedBone(actor.bones, collider.capsule.from, index)
                  .worldPosition,
              },
              to: {
                ...resolvedBone(actor.bones, collider.capsule.to, index)
                  .worldPosition,
              },
              radius: collider.capsule.radius,
            };
          },
        ),
        ...(skin === null
          ? {}
          : { bones: skinPose(actors, skin.actor, skinBones, index) }),
      };
    },
  );
  return {
    state: simulateSoftBodyWithBoundaries(
      props.domain,
      props.step,
      boundaries,
      props.state ?? null,
    ),
    budget: {
      subjectIndex: props.subjectIndex,
      maxSubjects: props.maxSubjects,
      anchorsPerStep: movingAnchors.length,
      capsulesPerStep: bodyCapsules.length,
      bonesPerStep: skinBones.length,
      boundaryRecords:
        boundaries.length *
        (movingAnchors.length + bodyCapsules.length + skinBones.length),
    },
  };
}

/*
 * Read the skin actor's resolved frame of every bone the skin weights name.
 */
function skinPose(
  actors: ReadonlyMap<string, IAutoMovieWearableSoftActorPose>,
  name: string,
  bones: readonly AutoMovieHumanoidBone[],
  step: number,
): IAutoMovieResolvedBone[] {
  const actor: IAutoMovieWearableSoftActorPose | undefined = actors.get(name);
  if (actor === undefined)
    throw new Error(
      `wearable soft frame[${step}] is missing skin actor "${name}"`,
    );
  return bones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone =>
      resolvedBone(actor.bones, bone, step),
  );
}

/*
 * Index caller-owned frame subject references by unique ids; duplicate
 * admission preserves named frame diagnostics.
 */

function keyed<Entry>(
  entries: readonly Entry[],
  key: (entry: Entry) => string,
  label: string,
  step: number,
): ReadonlyMap<string, Entry> {
  const output: Map<string, Entry> = new Map<string, Entry>();
  for (const entry of entries) {
    const id: string = key(entry);
    if (output.has(id))
      throw new Error(
        `wearable soft frame[${step}] ${label} ids must be unique`,
      );
    output.set(id, entry);
  }
  return output;
}

/*
 * Scan all supplied bone rows to refuse duplicate or missing required names,
 * returning the unique caller-owned pose reference.
 */

function resolvedBone(
  bones: readonly IAutoMovieResolvedBone[],
  name: AutoMovieHumanoidBone,
  step: number,
): IAutoMovieResolvedBone {
  let resolved: IAutoMovieResolvedBone | undefined;
  for (const bone of bones)
    if (bone.bone === name) {
      if (resolved !== undefined)
        throw new Error(`wearable soft frame[${step}] repeats bone "${name}"`);
      resolved = bone;
    }
  if (resolved === undefined)
    throw new Error(`wearable soft frame[${step}] is missing bone "${name}"`);
  return resolved;
}

/*
 * Validate a rigid world placement and local metre offset, rotate the offset
 * without scale, and allocate its translated target.
 */

function resolveLocalPoint(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  offset: IAutoMovieVector3,
): IAutoMovieVector3 {
  assertQuaternion(rotation, "moving subject rotation");
  const rotated: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    offset,
  );
  return {
    x: position.x + rotated.x,
    y: position.y + rotated.y,
    z: position.z + rotated.z,
  };
}

/*
 * Refuse a squared unit-length error above 1e-6 before
 * rotating a moving anchor offset.
 */

function assertQuaternion(value: IAutoMovieQuaternion, label: string): void {
  const squaredLength: number =
    value.x * value.x +
    value.y * value.y +
    value.z * value.z +
    value.w * value.w;
  if (Math.abs(squaredLength - 1) > 1e-6)
    throw new Error(`${label} must be unit length`);
}

/*
 * Admit nonnegative safe subject/budget integers and refuse a slot at or beyond
 * its declared live-subject ceiling.
 */

function assertAdmission(subjectIndex: number, maxSubjects: number): void {
  if (maxSubjects < 0)
    throw new Error(
      "wearable soft max subjects must be a non-negative integer",
    );
  if (subjectIndex < 0)
    throw new Error(
      "wearable soft subject index must be a non-negative integer",
    );
  if (subjectIndex >= maxSubjects)
    throw new Error(
      `wearable soft subject index ${subjectIndex} exceeds the declared ${maxSubjects}-subject budget`,
    );
}
