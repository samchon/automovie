import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionChain,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieMotionChain,
  IAutoMovieMotionLeggedFailure,
  IAutoMovieMotionPose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { ILimbKey } from "./ILimbKey";
import type { IPostureFootKey } from "./IPostureFootKey";
import type { IPostureLimb } from "./IPostureLimb";
import type { IPosturePlacedFoot } from "./IPosturePlacedFoot";
import type { PostureBend } from "./PostureBend";
import { prepareLeggedArticulationClosure } from "./leggedArticulation-operations/prepareLeggedArticulationClosure";
import { readLeggedArticulationSide } from "./leggedArticulation-operations/readLeggedArticulationSide";
import { LEGGED_POSE_SOLVER } from "./leggedPose-operations/LEGGED_POSE_SOLVER";
import { refuseLeggedPosture } from "./refuseLeggedPosture";

/** Fit every supported limb key before preparing its playback. */
export function prepareLeggedPostureLimb<
  Effector extends string,
  Link extends string,
>(
  plant: IPosturePlacedFoot<Effector, Link>,
  bones: Partial<Record<Link, IAutoMovieArticulatedRig.IBone<Link>>>,
  entity: IAutoMovieEntity.IPrepared<Link, string>,
  keys: readonly IPostureFootKey<Effector, Link>[],
): IPostureLimb<Link> | IAutoMovieMotionLeggedFailure {
  const links: readonly Link[] = [...plant.effector.chain];
  const parent: Link | null = bones[links[0]!]!.parent;
  if (links.length < 3 || links.length > 5 || parent === null)
    return refuseLeggedPosture(
      "entity.effectors",
      plant.id,
      "Bind the foot to three to five links with a parent.",
    );
  const chain: IAutoMovieMotionChain.ILink[] = [];
  for (const id of links) {
    const bone: IAutoMovieArticulatedRig.IBone<Link> = bones[id]!;
    if (
      bone.joint.type !== "spherical" ||
      bone.joint.limit.type !== "free" ||
      (bone.joint.locked?.length ?? 0) > 0
    )
      return refuseLeggedPosture(
        "entity.rig",
        id,
        "Use freely turning spherical joints in the planted chain.",
      );
    chain.push({
      link: id,
      rest: { position: bone.rest.translation, rotation: bone.rest.rotation },
      axes: bone.joint.axes,
      limit: bone.joint.limit,
    });
  }
  const side: IAutoMovieVector3 | null = readLeggedArticulationSide(chain);
  if (side === null)
    return refuseLeggedPosture(
      "entity.effectors", plant.id, "Give the planted chain a bent rest plane.",
    );
  const close: ReturnType<typeof prepareLeggedArticulationClosure> =
    prepareLeggedArticulationClosure(chain, side);
  const bend: PostureBend | null = plant.pair === "hind" && keys.some(
    (key: IPostureFootKey<Effector, Link>): boolean => key.seated,
  ) ? prepareBend(side, plant.side) : null;
  const point: IAutoMovieVector3 = plant.effector.contact.position;
  const tipLink: Link = plant.effector.link;
  const distalLink: Link | undefined = bend === null || links.length === 3
    ? undefined
    : links[links.length - 2];
  const demand: Link[] = distalLink === undefined
    ? [tipLink]
    : [tipLink, distalLink];
  const placedLinks: (
    pose: IAutoMovieMotionPose<Link>,
  ) => Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>> =
    entity.links?.(demand) ??
    ((pose: IAutoMovieMotionPose<Link>) => entity.pose(pose).links);
  const tip: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.subtract(
      plant.position,
      AutoMovieEngineQuaternion.rotateVector(plant.rotation, point),
    ),
    rotation: plant.rotation,
  };
  try {
    const reach: ReturnType<typeof AutoMovieEngineMotionChain.prepareReach> =
      AutoMovieEngineMotionChain.prepareReach({
        chain,
        point,
        solver: LEGGED_POSE_SOLVER,
      });
    const fitted: ILimbKey[] = [];
    for (const [i, key] of keys.entries()) {
      const base: IAutoMovieQuaternion[] = links.map(
        (link: Link): IAutoMovieQuaternion => key.pose.links[link] ?? IDENTITY,
      );
      const { type, time, seated } = key;
      if (key.planted !== undefined && !key.planted.includes(plant.id)) {
        fitted.push({
          type,
          time,
          tip: key.frame.links[tipLink],
          rotations: base,
          distal: distalLink === undefined
            ? undefined
            : key.frame.links[distalLink]!.rotation,
          seated,
        });
        continue;
      }
      const carrier: IAutoMovieRigidTransform = key.frame.links[parent];
      const direction: IAutoMovieVector3 | undefined = bend?.(
        carrier,
        seated ? 1 : 0,
      );
      const rotations: IAutoMovieQuaternion[] = close(
        carrier,
        reach({
          base,
          parent: carrier,
          target: plant.position,
          rotation: plant.rotation,
        }).rotations,
        tip.position,
        tip.rotation,
        direction === undefined ? undefined : { bend: direction, distal: undefined },
      );
      const placed: Partial<Record<Link, IAutoMovieQuaternion>> = {
        ...key.pose.links,
      };
      for (const [slot, link] of links.entries()) placed[link] = rotations[slot]!;
      const measured: Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>> =
        placedLinks({ ...key.pose, links: placed });
      const actual: IAutoMovieRigidTransform = measured[tipLink]!;
      const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        actual.position,
        AutoMovieEngineQuaternion.rotateVector(actual.rotation, point),
      );
      const miss: number = AutoMovieEngineVector3.distance(
        contact,
        plant.position,
      );
      if (miss > AutoMovieEngineFilmTolerance.RIGID)
        return refuseLeggedPosture(
          `keys[${i}].planted`,
          plant.id,
          "Place the body where the limb can reach its plant.",
          `The foot misses its ground position by ${miss} m.`,
        );
      fitted.push({
        type,
        time,
        tip,
        rotations,
        distal: distalLink === undefined
          ? undefined
          : measured[distalLink]!.rotation,
        seated,
      });
    }
    return { id: plant.id, links, parent, keys: fitted, close, bend };
  } catch (error) {
    return refuseLeggedPosture(
      "entity.effectors",
      plant.id,
      "Give a nondegenerate limb chain.",
      String(error),
    );
  }
}

/**
 * Select the raised knee branch when the hind limb folds under the haunches.
 * Ozz Animation's two-bone IK accepts a pole independent of the parent frame
 * (744eb9d, samples/two_bone_ik/sample_two_bone_ik.cc). Pass the pole outward
 * during the transition so it does not cross the sagittal reach line when the
 * standing and seated directions project to opposite sides of that line.
 */
function prepareBend(
  neutral: IAutoMovieVector3,
  side: "left" | "right",
): PostureBend {
  const outward: number = side === "left" ? 1 : -1;
  const departure: number = Math.sin(
    (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Math.PI) / 180,
  );
  return (carrier: IAutoMovieRigidTransform, weight: number): IAutoMovieVector3 | undefined => {
    if (weight <= 0) return undefined;
    const standing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      carrier.rotation,
      neutral,
    );
    return {
      x: standing.x * (1 - weight) + outward * (Math.sin(Math.PI * weight) + weight * departure),
      y: standing.y * (1 - weight) + weight,
      z: standing.z * (1 - weight),
    };
  };
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
