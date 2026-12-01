import type {
  IAutoMovieClip,
  IAutoMovieEntity,
  IAutoMovieMotionPose,
  IAutoMovieMotionToClip,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineEntity } from "../../entity/AutoMovieEngineEntity";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineResolve } from "../../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineMotionSampling } from "../AutoMovieEngineMotionSampling";

export function entityPlanToClipMotionClip<Link extends string>(
  props:
    | IAutoMovieMotionToClip.IEntityProps<Link>
    | IAutoMovieMotionToClip.IEntityArticulatedProps<Link>,
): IAutoMovieClip {
  const { id, node, plan, window = plan, sampleRate = 24 } = props;
  const duration: number = window.to - window.from;
  if (!(duration > 0 && duration < Infinity))
    throw new RangeError(
      "The entity clip needs a finite positive shot window.",
    );
  const start: number = Math.max(window.from, plan.from);
  const end: number = Math.min(window.to, plan.to);
  if (!(start <= end))
    throw new RangeError("The entity plan must overlap its shot window.");
  if (sampleRate !== null && !(sampleRate > 0 && sampleRate < Infinity))
    throw new RangeError(
      "The entity clip needs a finite positive sample rate.",
    );

  const filmTimes: Set<number> = new Set(
    sampleRate === null
      ? [start, end]
      : AutoMovieEngineMotionSampling.windowSampleTimes(start, end, sampleRate),
  );
  for (const instant of plan.instants)
    if (instant.seconds >= start && instant.seconds <= end)
      filmTimes.add(instant.seconds);

  const articulation: IPreparedLinks<Link> | undefined =
    props.links === undefined || props.links.length === 0
      ? undefined
      : prepareLinks(node, props.plan.entity, props.links);
  const times: number[] = [];
  const root: ITransformKeys = { node, positions: [], rotations: [] };
  let previous: number = -Infinity;
  for (const seconds of [...filmTimes].sort((a, b) => a - b)) {
    const local: number = seconds - window.from;
    if (local <= previous)
      throw new RangeError(
        "The shot clock cannot represent distinct entity keys.",
      );
    previous = local;
    const pose: IAutoMovieMotionPose<Link> = plan.pose(seconds);
    times.push(local);
    appendFrame(root, pose.root);
    if (articulation !== undefined) {
      // The placement cancels in parent-local coordinates. Solve in the
      // entity frame to keep a distant world origin out of the subtraction.
      const frames: Readonly<Record<Link, IAutoMovieRigidTransform>> =
        articulation.rig.pose({ ...pose, root: ORIGIN }).links;
      for (const keys of articulation.tracks) {
        const frame: IAutoMovieRigidTransform = frames[keys.link];
        appendFrame(
          keys,
          keys.parent === null ? frame : relativeTo(frames[keys.parent], frame),
        );
      }
    }
  }

  return {
    id,
    name: props.name ?? null,
    duration,
    loop: false,
    tracks: [root, ...(articulation?.tracks ?? [])].flatMap((keys) =>
      tracksOf(keys, times),
    ),
  };
}

interface ITransformKeys {
  node: string;
  positions: number[];
  rotations: number[];
}

interface ILinkKeys<Link extends string> extends ITransformKeys {
  link: Link;
  parent: Link | null;
}

interface IPreparedLinks<Link extends string> {
  rig: IAutoMovieEntity.IPrepared<Link>;
  tracks: ILinkKeys<Link>[];
}

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/* Resolve author-declared node addresses and parent links once for the bake. */
function prepareLinks<Link extends string>(
  placement: string,
  entity: IAutoMovieEntity<Link>,
  bindings: readonly IAutoMovieMotionToClip.IEntityLinkBinding<Link>[],
): IPreparedLinks<Link> {
  const parents: ReadonlyMap<Link, Link | null> = new Map(
    entity.rig.bones.map((bone) => [bone.bone, bone.parent]),
  );
  const root: Link | undefined = entity.rig.bones.find(
    (bone) => bone.parent === null,
  )?.bone;
  const nodes: Map<string, Link> = new Map();
  const links: Set<Link> = new Set();
  for (const { link, node } of bindings) {
    if (!parents.has(link))
      throw new RangeError(`Unknown entity clip link ${link}.`);
    if (links.has(link) || nodes.has(node.id))
      throw new RangeError(
        `Duplicate entity clip link or joint node ${link} (${node.id}).`,
      );
    const scale: IAutoMovieVector3 = node.transform.scale;
    if (scale.x !== 1 || scale.y !== 1 || scale.z !== 1)
      throw new RangeError(
        `Entity clip joint node ${node.id} needs unit scale.`,
      );
    links.add(link);
    nodes.set(node.id, link);
  }

  const tracks: ILinkKeys<Link>[] = bindings.map(({ link, node }) => {
    const parent: Link | null | undefined =
      node.parent === null ? null : nodes.get(node.parent);
    const rigParent: Link | null | undefined = parents.get(link);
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

function relativeTo(
  parent: IAutoMovieRigidTransform,
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    parent.rotation,
  );
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(frame.position, parent.position),
    ),
    rotation: AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
  };
}

function appendFrame(
  keys: ITransformKeys,
  frame: IAutoMovieRigidTransform,
): void {
  const { position, rotation } = frame;
  keys.positions.push(position.x, position.y, position.z);
  keys.rotations.push(rotation.x, rotation.y, rotation.z, rotation.w);
}

function tracksOf(
  keys: ITransformKeys,
  times: readonly number[],
): IAutoMovieTrack[] {
  return [
    {
      channel: { kind: "node", node: keys.node, path: "translation" },
      interpolation: "linear",
      times: [...times],
      values: keys.positions,
    },
    {
      channel: { kind: "node", node: keys.node, path: "rotation" },
      interpolation: "linear",
      times: [...times],
      values: keys.rotations,
    },
  ];
}
