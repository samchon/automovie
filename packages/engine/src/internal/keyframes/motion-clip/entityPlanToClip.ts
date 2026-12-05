import {
  IAutoMovieVector3,
  type IAutoMovieClip,
  type IAutoMovieEntity,
  type IAutoMovieMotionPose,
  type IAutoMovieMotionToClip,
  type IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieEngineEntity } from "../../../entity/AutoMovieEngineEntity";
import { AutoMovieEngineResolve } from "../../../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineMotionSampling } from "../../../motion/AutoMovieEngineMotionSampling";
import type { ITransformKeys } from "./ITransformKeys";
import { appendEntityFrame } from "./appendEntityFrame";
import { ascending } from "./ascending";
import { entityTracks } from "./entityTracks";
import { prepareRelativeTransform } from "./prepareRelativeTransform";

interface ILinkKeys<Link extends string> extends ITransformKeys {
  link: Link;
  parent: Link | null;
}

interface IPreparedLinks<Link extends string> {
  rig: IAutoMovieEntity.IPrepared<Link>;
  tracks: ILinkKeys<Link>[];
}

const ENTITY_ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** Resolve author-declared node addresses and parent links once for the bake. */
function prepareEntityLinks<Link extends string>(
  placement: string,
  entity: IAutoMovieEntity<Link>,
  bindings: readonly IAutoMovieMotionToClip.IEntityLinkBinding<Link>[],
): IPreparedLinks<Link> {
  // Each binding's authored link and joint node resolve here, once.
  const { bones }: IAutoMovieEntity<Link>["rig"] = entity.rig;
  const root: Link | undefined = bones.find(
    (bone) => bone.parent === null,
  )?.bone;
  const records = bindings.map(({ link, node }, index) => {
    const record = bones.find((bone) => bone.bone === link);
    if (record === undefined)
      throw new RangeError(`Unknown entity clip link ${link}.`);
    for (let k: number = 0; k < index; ++k)
      if (bindings[k]!.link === link || bindings[k]!.node.id === node.id)
        throw new RangeError(
          `Duplicate entity clip link or joint node ${link} (${node.id}).`,
        );
    const scale: IAutoMovieVector3 = node.transform.scale;
    if (scale.x !== 1 || scale.y !== 1 || scale.z !== 1)
      throw new RangeError(
        `Entity clip joint node ${node.id} needs unit scale.`,
      );
    return record;
  });

  const tracks: ILinkKeys<Link>[] = bindings.map(({ link, node }, index) => {
    const parent: Link | null | undefined =
      node.parent === null
        ? null
        : bindings.find((other) => other.node.id === node.parent)?.link;
    const rigParent: Link | null = records[index]!.parent;
    if (
      parent === undefined ||
      (parent === null
        ? rigParent !== null && rigParent !== root
        : parent !== rigParent)
    )
      throw new RangeError(
        `Entity clip joint node ${node.id} needs its matching rig parent.`,
      );
    return {
      node: AutoMovieEngineResolve.placementChildNode(placement, node.id),
      link,
      parent,
      positions: [],
      rotations: [],
    };
  });
  return { rig: AutoMovieEngineEntity.prepare(entity), tracks };
}

/**
 * Bake an entity plan's world root placement to a staged node clip.
 *
 * The pose reader receives film seconds. Non-looping translation and rotation
 * tracks write shot-local seconds, keeping the active span's endpoints and
 * exact named instants alongside the regular samples. Linear position
 * interpolation and quaternion slerp approximate the plan between keys. The
 * first key gives the node authority when the plan enters the shot, and the
 * last pose holds under the ordinary object-motion reader. With link
 * bindings, the plan's posed rig also drives declared prop joints with
 * translation and rotation relative to their staged parents. Sample a
 * continuous joint densely enough to resolve its turn between keys.
 *
 * @throws {RangeError} If the shot window has no finite positive duration,
 *   has no overlap with the plan, cannot distinguish the key times, or the
 *   sample rate cannot produce a bounded ordered grid. Bindings must name
 *   unique rig links and unit-scale joint nodes with matching parents.
 */
export function entityPlanToClip<Link extends string>(
  props:
    | IAutoMovieMotionToClip.IEntityProps<Link>
    | IAutoMovieMotionToClip.IEntityArticulatedProps<Link>,
): IAutoMovieClip {
  const { id, node, plan, window = plan, sampleRate = 24 } = props;
  const duration: number = window.end - window.start;
  // The clip samples a bounded window.
  if (duration <= 0 || duration === Infinity)
    throw new RangeError(
      "The entity clip needs a finite positive shot window.",
    );
  const start: number = Math.max(window.start, plan.start);
  const end: number = Math.min(window.end, plan.end);
  if (start > end)
    throw new RangeError("The entity plan must overlap its shot window.");
  if (sampleRate !== null && (sampleRate <= 0 || sampleRate === Infinity))
    throw new RangeError(
      "The entity clip needs a finite positive sample rate.",
    );

  const articulation: IPreparedLinks<Link> | undefined =
    props.links === undefined || props.links.length === 0
      ? undefined
      : prepareEntityLinks(node, props.plan.entity, props.links);
  const filmTimes: number[] = (
    sampleRate === null
      ? [start, end]
      : AutoMovieEngineMotionSampling.prepareWindowSampleTimes(
          start,
          end,
          sampleRate,
        )
  ).slice();
  // The end is a key already, and equal keys are written once below.
  for (const instant of plan.instants)
    if (start <= instant.time && instant.time < end)
      filmTimes.push(instant.time);

  const samples: number[] = ascending(filmTimes);
  const times: number[] = [];
  let previous: number = -Infinity;
  for (const film of samples) {
    const local: number = film - window.start;
    if (local <= previous)
      throw new RangeError(
        "The shot clock cannot represent distinct entity keys.",
      );
    previous = local;
    times.push(local);
  }
  const root: ITransformKeys = { node, positions: [], rotations: [] };
  for (const film of samples) {
    const pose: IAutoMovieMotionPose<Link> = plan.pose(film);
    appendEntityFrame(root, pose.root);
    if (articulation !== undefined) {
      // The placement cancels in parent-local coordinates. Solve in the
      // entity frame to keep a distant world origin out of the subtraction.
      const frames: Readonly<Record<Link, IAutoMovieRigidTransform>> =
        articulation.rig.pose({ ...pose, root: ENTITY_ORIGIN }).links;
      for (const keys of articulation.tracks) {
        const frame: IAutoMovieRigidTransform = frames[keys.link];
        appendEntityFrame(
          keys,
          keys.parent === null
            ? frame
            : prepareRelativeTransform(frames[keys.parent])(frame),
        );
      }
    }
  }

  return {
    id,
    name: props.name ?? null,
    duration,
    loop: "none",
    tracks: [root, ...(articulation?.tracks ?? [])].flatMap((keys) =>
      entityTracks(keys, times),
    ),
  };
}
