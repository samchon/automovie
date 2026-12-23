import { AutoMovieCompiler, type IAutoMovieCompilerMotion } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryText } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieClip,
  IAutoMovieExternalMotionNodeInspection,
  IAutoMovieImportedNodeBoneMapping,
  IAutoMovieMotionImport,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assertPositiveScale } from "../gltf/rig/assertPositiveScale";
import { composeLocalTransform } from "../gltf/rig/composeLocalTransform";
import { turnRotationValues } from "../gltf/rig/turnRotationValues";
import { recordImportedMotion } from "./recordImportedMotion";

const STILL: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

/**
 * Converts one confirmed take to clinical motion on a normalized source rig.
 *
 * The returned skeleton has the source's joint positions and no rest rotation.
 * With `W` a node's world rest rotation and `P` the world rest rotation above it,
 * a local key `A` becomes `P A W^-1`, so the same posture gives the same motion
 * whatever the source's local axes and static helper nodes are. The hips
 * translation passes through the world rest transform above the hips.
 *
 * Follows `how_to_transform_human_pose.md` of `VRMC_vrm_animation-1.0` in vrm-c's
 * `vrm-specification` at 94e82dd346, where `P` is written `W L^-1`, and
 * `_parseAnimation` of `VRMAnimationLoaderPlugin.ts` in pixiv's three-vrm at
 * 52e006029a for the hips and the ignored translations. MIT License, Copyright
 * (c) 2019-2026 pixiv Inc.
 *
 * @throws On a pinned file other than the one read, an unknown take, an invalid
 *   mapping, a scale that is not positive at or above a mapped node, or an
 *   animated node without a bone above a mapped one.
 */
export function prepareImportedMotion(
  selection: IAutoMovieMotionImport.ISelection,
): IAutoMovieMotionImport.IPrepared {
  const { source, mapping }: IAutoMovieMotionImport.ISelection = selection;
  const receipt: IAutoMovieMotionImport.IReceipt =
    recordImportedMotion(selection);
  const take: IAutoMovieClip | undefined = source.takes.find(
    ({ id }: IAutoMovieClip): boolean => id === selection.take,
  );
  if (take === undefined)
    throw new Error(
      `Imported motion take "${selection.take}" is not present in the source.`,
    );
  const nodes: Map<string, IAutoMovieExternalMotionNodeInspection> = new Map(
    source.nodes.map(
      (
        node: IAutoMovieExternalMotionNodeInspection,
      ): [string, IAutoMovieExternalMotionNodeInspection] => [node.id, node],
    ),
  );
  const boneOf: Map<string, AutoMovieHumanoidBone> = admitMapping(
    mapping,
    nodes,
  );

  const worlds: Map<string, IAutoMovieTransform> = new Map();
  function worldOf(id: string | null): IAutoMovieTransform {
    if (id === null) return STILL;
    let world: IAutoMovieTransform | undefined = worlds.get(id);
    if (world === undefined) {
      const node: IAutoMovieExternalMotionNodeInspection = nodes.get(id)!;
      assertPositiveScale(node);
      world = composeLocalTransform(worldOf(node.parent), node.transform);
      worlds.set(id, world);
    }
    return world;
  }

  const moving: Set<string> = new Set(
    take.tracks.flatMap(({ channel }: IAutoMovieTrack): string[] =>
      channel.kind === "node" && channel.path !== "weights"
        ? [channel.node]
        : [],
    ),
  );
  const bones: { depth: number; bone: IAutoMovieBone }[] = mapping.map(
    ({ node, bone }: IAutoMovieImportedNodeBoneMapping): {
      depth: number;
      bone: IAutoMovieBone;
    } => {
      let depth: number = 0;
      let parent: string | null = null;
      for (
        let above: string | null = nodes.get(node)!.parent;
        above !== null;
        above = nodes.get(above)!.parent
      ) {
        ++depth;
        if (boneOf.has(above)) parent ??= above;
        else if (moving.has(above))
          throw new Error(
            `Imported motion take "${take.id}" animates node "${above}", which has no mapped bone, above "${bone}".`,
          );
      }
      if ((parent === null) !== (bone === "hips"))
        throw new Error(
          bone === "hips"
            ? `Imported motion bone "hips" must not lie below "${boneOf.get(parent!)!}".`
            : `Imported motion bone "${bone}" must lie below a mapped bone.`,
        );
      const at: IAutoMovieVector3 = worldOf(node).translation;
      const from: IAutoMovieVector3 = worldOf(parent).translation;
      return {
        depth,
        bone: {
          bone,
          parent: parent === null ? null : boneOf.get(parent)!,
          rest: {
            translation: { x: at.x - from.x, y: at.y - from.y, z: at.z - from.z },
            rotation: { ...STILL.rotation },
            scale: { ...STILL.scale },
          },
          constraint: null,
        },
      };
    },
  );
  const skeleton: IAutoMovieMotionImport.IPrepared["source"] = {
    id: selection.skeleton,
    bones: bones
      .sort(
        (
          left: { depth: number; bone: IAutoMovieBone },
          right: { depth: number; bone: IAutoMovieBone },
        ): number =>
          left.depth - right.depth ||
          AutoMovieGeometryText.compareCodeUnits(left.bone.bone, right.bone.bone),
      )
      .map(
        ({ bone }: { depth: number; bone: IAutoMovieBone }): IAutoMovieBone =>
          bone,
      ),
  };

  const omitted: IAutoMovieMotionImport.IOmitted[] = [];
  const tracks: IAutoMovieTrack[] = [];
  const turned: Set<string> = new Set();
  for (const track of take.tracks) {
    if (track.channel.kind !== "node")
      throw new Error("Imported motion supports only node tracks.");
    const { node, path }: { node: string; path: IAutoMovieMotionImport.IOmitted["path"] } =
      track.channel;
    const reason: IAutoMovieMotionImport.IOmitted["reason"] | null = omission(
      source,
      boneOf.get(node),
      node,
      path,
    );
    if (reason !== null) {
      omitted.push({ node, path, reason });
      continue;
    }
    const above: IAutoMovieTransform = worldOf(nodes.get(node)!.parent);
    if (path === "rotation") turned.add(node);
    tracks.push({
      ...track,
      channel: { kind: "node", node, path },
      times: [...track.times],
      values:
        path === "rotation"
          ? normalizeRotations(track, above.rotation, worldOf(node).rotation)
          : normalizeTranslations(track, above),
    });
  }

  // A node without a rotation track keeps its rest rotation, which is none here.
  for (const { channel, times, interpolation } of [...tracks])
    if (
      channel.kind === "node" &&
      channel.path === "translation" &&
      turned.has(channel.node) === false
    ) {
      turned.add(channel.node);
      tracks.push({
        channel: { kind: "node", node: channel.node, path: "rotation" },
        times: [times[0]!],
        values:
          interpolation === "cubicspline"
            ? [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0]
            : [0, 0, 0, 1],
        interpolation,
      });
    }

  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const adopted: ReturnType<IAutoMovieCompilerMotion["author"]["adopt"]> = compiler.motion.author.adopt({
      clip: { ...take, tracks },
      sourceSkeleton: skeleton,
      mapping: mapping.filter(
        ({ node }: IAutoMovieImportedNodeBoneMapping): boolean =>
          turned.has(node),
      ),
      motionId: selection.motionId,
      ...(selection.tolerance === undefined
        ? {}
        : { tolerance: selection.tolerance }),
      ...(selection.sampleRate === undefined
        ? {}
        : { sampleRate: selection.sampleRate }),
    });
    if (!adopted.success)
      throw new Error(adopted.errors.map((finding) => finding.reason).join(" "), {
        cause: adopted.errors,
      });
    return { source: skeleton, motion: adopted.value, omitted, receipt };
  } finally {
    compiler.close();
  }
}

function admitMapping(
  mapping: readonly IAutoMovieImportedNodeBoneMapping[],
  nodes: ReadonlyMap<string, IAutoMovieExternalMotionNodeInspection>,
): Map<string, AutoMovieHumanoidBone> {
  const boneOf: Map<string, AutoMovieHumanoidBone> = new Map();
  const taken: Set<AutoMovieHumanoidBone> = new Set();
  for (const { node, bone } of mapping) {
    if (nodes.has(node) === false)
      throw new Error(
        `Imported motion mapping node "${node}" is not present in the source.`,
      );
    if (boneOf.has(node))
      throw new Error(`Imported motion mapping repeats node "${node}".`);
    if (taken.has(bone))
      throw new Error(`Imported motion mapping repeats bone "${bone}".`);
    boneOf.set(node, bone);
    taken.add(bone);
  }
  if (taken.has("hips") === false)
    throw new Error('Imported motion mapping needs the bone "hips".');
  return boneOf;
}

/** Why a clinical motion cannot carry a track, or null when it can. */
function omission(
  source: IAutoMovieMotionImport.ISelection["source"],
  bone: AutoMovieHumanoidBone | undefined,
  node: string,
  path: IAutoMovieMotionImport.IOmitted["path"],
): IAutoMovieMotionImport.IOmitted["reason"] | null {
  if (bone === undefined)
    return source.expressions?.some(
      (expression: IAutoMovieMotionImport.IExpression): boolean =>
        expression.node === node,
    )
      ? "expression"
      : source.lookAt?.node === node
        ? "lookAt"
        : "unmapped";
  if (path === "scale" || path === "weights") return path;
  return path === "translation" && bone !== "hips" ? "translation" : null;
}

function normalizeRotations(
  { values, interpolation }: IAutoMovieTrack,
  above: IAutoMovieQuaternion,
  world: IAutoMovieQuaternion,
): number[] {
  const turned: number[] = turnRotationValues(
    values,
    above,
    AutoMovieGeometryQuaternion.inverse(world),
  );

  // A spline's tangents share the scale of its values, so only plain keys are
  // brought back to unit length.
  const cubic: boolean = interpolation === "cubicspline";
  for (let at: number = cubic ? 4 : 0; at < turned.length; at += cubic ? 12 : 4) {
      const length: number = Math.hypot(
        turned[at]!,
        turned[at + 1]!,
        turned[at + 2]!,
        turned[at + 3]!,
      );
      // Detect overflow or degeneracy of the quaternion length.
      if (length <= 0 || length === Infinity)
        throw new Error("A rotation key must have finite nonzero length.");
      if (!cubic)
        for (let axis: number = 0; axis < 4; ++axis) turned[at + axis]! /= length;
  }
  return turned;
}

function normalizeTranslations(
  { values, interpolation }: IAutoMovieTrack,
  above: IAutoMovieTransform,
): number[] {
  const moved: number[] = [];
  for (let at: number = 0; at < values.length; at += 3) {
    // Cubic-spline triplets are in-tangent, value, out-tangent. A tangent is a
    // velocity, which the position of the parent does not move.
    const velocity: boolean =
      interpolation === "cubicspline" && (at / 3) % 3 !== 1;
    const { x, y, z }: IAutoMovieVector3 = composeLocalTransform(
      velocity ? { ...above, translation: STILL.translation } : above,
      {
        ...STILL,
        translation: {
          x: values[at]!,
          y: values[at + 1]!,
          z: values[at + 2]!,
        },
      },
    ).translation;
    moved.push(x, y, z);
  }
  return moved;
}
