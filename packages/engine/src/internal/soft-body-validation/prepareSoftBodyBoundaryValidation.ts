import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftCollider,
  IAutoMovieSoftColliderBodyCapsule,
} from "@automovie/interface";

import {
  AutoMovieEngineBoneIndex,
} from "../../kinematics/AutoMovieEngineBoneIndex";
import {
  AutoMovieEngineBoneNames,
} from "../../kinematics/AutoMovieEngineBoneNames";
import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";
import {
  softBodyParticleCount,
} from "../soft-body-lattice/softBodyParticleCount";
import {
  softWearableWeightedBones,
} from "../soft-body-wearable/softWearableWeightedBones";

/** Validate a resolved sample of the prepared domain's boundary. */
export function prepareSoftBodyBoundaryValidation(
  domain: ISoftBodyDomainOrCloth,
  authored: ReadonlySet<number> | undefined,
  externalCapsules: readonly string[] = [],
): (boundary: IAutoMovieSoftBodyBoundarySample, index: number) => void {
  const count: number = softBodyParticleCount(domain);
  const movingAnchorParticles: number[] = domain.anchors
    .filter(
      (anchor: IAutoMovieSoftAnchor): boolean => anchor.binding !== undefined,
    )
    .map((anchor: IAutoMovieSoftAnchor): number => anchor.particle);
  const bodyCapsuleIds: string[] = domain.colliders
    .flatMap(
      (
        collider: IAutoMovieSoftCollider,
      ): IAutoMovieSoftColliderBodyCapsule[] =>
        collider.kind === "body-capsule" ? [collider] : [],
    )
    .map(
      (collider: IAutoMovieSoftColliderBodyCapsule): string => collider.id,
    );
  const skinBones: AutoMovieHumanoidBone[] = softWearableWeightedBones(
    "lattice" in domain ? (domain.skin?.particles ?? []) : [],
  );
  const resolvedCapsules: ReadonlySet<string> = new Set([
    ...bodyCapsuleIds,
    ...externalCapsules,
  ]);
  const capsuleRequirement: string =
    externalCapsules.length === 0
      ? "authored body capsule"
      : "registered capsule";
  const unknownCapsule: string =
    externalCapsules.length === 0
      ? "an authored body capsule"
      : "a registered capsule";
  const skinBoneIndexes: number[] = skinBones.map(
    (bone: AutoMovieHumanoidBone): number => AutoMovieEngineBoneIndex[bone],
  );
  const movingAnchor: Set<number> = new Set(movingAnchorParticles);
  return (
    boundary: IAutoMovieSoftBodyBoundarySample,
    index: number,
  ): void => {
    if (boundary.step !== index)
        throw new Error(
          `soft body "${domain.id}" moving boundary[${index}] must name absolute step ${index}`,
        );
    const named: Set<number> = new Set();
    for (const anchor of boundary.anchors) {
      if (
          !Number.isInteger(anchor.particle) ||
          anchor.particle < 0 ||
          anchor.particle >= count
        )
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] has an invalid anchor particle`,
          );
      if (
          !movingAnchor.has(anchor.particle) &&
          (authored === undefined || authored.has(anchor.particle))
        )
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] particle ${anchor.particle} is not an authored moving anchor`,
          );
      if (named.has(anchor.particle))
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] repeats anchor particle ${anchor.particle}`,
          );
      named.add(anchor.particle);
    }
    for (const particle of boundary.released ?? []) {
      if (!movingAnchor.has(particle))
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] releases particle ${particle}, which is not an authored moving anchor`,
          );
      if (named.has(particle))
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] both holds and releases particle ${particle}`,
          );
      named.add(particle);
    }
    for (const particle of movingAnchorParticles)
        if (!named.has(particle))
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] is missing authored moving anchor particle ${particle}`,
          );
    const capsuleIds = new Set<string>();
    for (const capsule of boundary.capsules) {
      if (capsuleIds.has(capsule.id))
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] repeats capsule "${capsule.id}"`,
          );
      capsuleIds.add(capsule.id);
      if (!resolvedCapsules.has(capsule.id))
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] capsule "${capsule.id}" is not ${unknownCapsule}`,
          );
      if (capsule.radius <= 0)
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] capsule radius must be positive`,
          );
    }
    for (const id of resolvedCapsules)
        if (!capsuleIds.has(id))
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] is missing ${capsuleRequirement} "${id}"`,
          );
    if (skinBones.length === 0) return;
    const bones: readonly IAutoMovieResolvedBone[] = boundary.bones ?? [];
      // Whether the boundary has carried each bone, by bone index.
    const posed: Uint8Array<ArrayBuffer> = new Uint8Array(
      AutoMovieEngineBoneNames.length,
    );
    for (const bone of bones) {
      const place: number = AutoMovieEngineBoneIndex[bone.bone];
      if (posed[place] === 1)
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] repeats skin bone "${bone.bone}"`,
          );
      posed[place] = 1;
    }
    for (const [at, bone] of skinBones.entries())
        if (posed[skinBoneIndexes[at]!] !== 1)
          throw new Error(
            `soft body "${domain.id}" moving boundary[${index}] is missing skin bone "${bone}"`,
          );
  };
}
