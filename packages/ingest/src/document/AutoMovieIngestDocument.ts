import type {
  AutoMovieHumanoidBone,
  AutoMovieInterpolation,
  AutoMovieNodeKind,
  IAutoMovieBone,
  IAutoMovieClip,
  IAutoMovieIngestResult,
  IAutoMovieNode,
  IAutoMovieSkeleton,
  IAutoMovieTrack,
  IAutoMovieTransform,
} from "@automovie/interface";
import type {
  Accessor,
  Animation,
  AnimationChannel,
  AnimationSampler,
  Camera,
  Document,
  Mesh,
  Node,
  Root,
  Skin,
  vec3,
  vec4,
} from "@gltf-transform/core";

import { composeLocalTransform } from "../internal/composeLocalTransform";
import { humanoidBoneOfName } from "../internal/humanoidBoneOfName";
import { accessorValues } from "./internal/accessorValues";

/*
 * Components per keyframe for each fixed-width path; `weights` varies.
 */
const COMPONENTS: Readonly<Record<AutoMovieNodeTrackPath, number | null>> = {
  translation: 3,
  rotation: 4,
  scale: 3,
  weights: null,
};

const INTERPOLATIONS: Readonly<Record<string, AutoMovieInterpolation>> = {
  LINEAR: "linear",
  STEP: "step",
  CUBICSPLINE: "cubicspline",
};

/** Maps parsed glTF documents to AutoMovie nodes, clips and humanoid bones. */
export namespace AutoMovieIngestDocument {
  /**
   * Maps a parsed glTF document to new node and animation records.
   *
   * Nodes retain their parent and local translation, rotation and scale. Tracks
   * retain the source interpolation and key times in seconds. The mapper
   * decodes normalized accessor values. Supply a valid parsed document with
   * internally consistent node and resource references.
   *
   * @param doc Parsed document, borrowed for the mapping.
   * @returns Owned graph and clip records.
   * @throws On an unsupported or malformed animation channel or sampler.
   */
  export function ingestDocument(doc: Document): IAutoMovieIngestResult {
    const root: Root = doc.getRoot();
    const gltfNodes: Node[] = root.listNodes();

    const idByNode: Map<Node, string> = new Map<Node, string>();
    gltfNodes.forEach((node: Node, i: number): void => {
      idByNode.set(node, `node_${i}`);
    });

    const parentByNode: Map<Node, Node> = new Map<Node, Node>();
    for (const node of gltfNodes)
      for (const child of node.listChildren()) parentByNode.set(child, node);

    const jointSet: Set<Node> = new Set<Node>();
    for (const skin of root.listSkins())
      for (const joint of skin.listJoints()) jointSet.add(joint);

    const meshIds: Map<Mesh, string> = indexIds(root.listMeshes());
    const cameraIds: Map<Camera, string> = indexIds(root.listCameras());
    const skinIds: Map<Skin, string> = indexIds(root.listSkins());

    const nodes: IAutoMovieNode[] = gltfNodes.map(
      (node: Node): IAutoMovieNode => {
        const parent: Node | undefined = parentByNode.get(node);
        const mesh: Mesh | null = node.getMesh();
        const camera: Camera | null = node.getCamera();
        const skin: Skin | null = node.getSkin();
        return {
          id: idByNode.get(node)!,
          name: node.getName() === "" ? null : node.getName(),
          parent: parent !== undefined ? idByNode.get(parent)! : null,
          kind: kindOf(node, jointSet),
          transform: nodeTransform(node),
          mesh: mesh !== null ? meshIds.get(mesh)! : null,
          camera: camera !== null ? cameraIds.get(camera)! : null,
          light: null,
          skin: skin !== null ? skinIds.get(skin)! : null,
        };
      },
    );

    const clips: IAutoMovieClip[] = root
      .listAnimations()
      .map((anim: Animation, i: number): IAutoMovieClip => {
        const tracks: IAutoMovieTrack[] = anim
          .listChannels()
          .map(
            (channel: AnimationChannel): IAutoMovieTrack =>
              toTrack(channel, idByNode),
          );
        return {
          id: `clip_${i}`,
          name: anim.getName() === "" ? null : anim.getName(),
          duration: tracks.reduce(
            (max: number, track: IAutoMovieTrack): number =>
              Math.max(max, track.times[track.times.length - 1]!),
            0,
          ),
          loop: "none",
          tracks,
        };
      });

    return { nodes, clips };
  }

  /**
   * Maps named skin joints onto the humanoid skeleton slots.
   *
   * The first joint claiming a slot in document order wins. Each bone's rest is
   * relative to its nearest mapped ancestor, including any intervening helper
   * transforms. A root retains its own local transform. Supply finite input
   * transforms with unit quaternions. The result uses TRS and drops shear
   * caused by noncommuting scales and rotations.
   *
   * @param doc Parsed document, borrowed for the mapping.
   * @param skeletonId Returned skeleton id, defaults to `"skeleton"`.
   * @returns The mapped skeleton or `null` when no joint maps to hips.
   * @throws On a cycle encountered while searching mapped ancestors.
   */
  export function humanoidSkeleton(
    doc: Document,
    skeletonId: string = "skeleton",
  ): IAutoMovieSkeleton | null {
    // Every skin is read in document order and the first joint to claim a slot
    // keeps it, because exporters bind clothes, hair and accessories as
    // separate skins in no guaranteed order and the body rig must be found
    // wherever it sits. The hierarchy is rebuilt over mapped joints only, and
    // every skipped helper's local TRS composes into the bone's rest, because
    // IAutoMovieBone.rest is relative to `parent` and a dropped helper offset or
    // roll would misplace every bone beneath it. A root bone keeps its own local
    // TRS, since armature and scene transforms belong to the imported object.
    const skins: Skin[] = doc.getRoot().listSkins();
    if (skins.length === 0) return null;

    const slotByNode: Map<Node, AutoMovieHumanoidBone> = new Map<
      Node,
      AutoMovieHumanoidBone
    >();
    const used: Set<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>();
    for (const skin of skins)
      for (const joint of skin.listJoints()) {
        const slot: AutoMovieHumanoidBone | undefined = humanoidBoneOfName(
          joint.getName(),
        );
        if (slot !== undefined && used.has(slot) === false) {
          slotByNode.set(joint, slot);
          used.add(slot);
        }
      }
    if (used.has("hips") === false) return null;

    const parentNode: Map<Node, Node> = new Map<Node, Node>();
    for (const node of doc.getRoot().listNodes())
      for (const child of node.listChildren()) parentNode.set(child, node);

    const bones: IAutoMovieBone[] = [];
    for (const [node, slot] of slotByNode) {
      const helpers: Node[] = [];

      // glTF's node hierarchy is a set of disjoint strict trees (glTF 2.0,
      // section 3.5, "Nodes and Hierarchy"), so the walk meets each ancestor
      // once and ends after at most every node; a document whose children
      // loop, which glTF-transform's `addChild` does not prevent, is refused
      // instead of circled.
      const walked: Set<Node> = new Set<Node>([node]);
      let ancestor: Node | undefined = parentNode.get(node);
      let parent: AutoMovieHumanoidBone | null = null;
      while (ancestor !== undefined) {
        if (walked.has(ancestor))
          throw new Error(
            `glTF node "${node.getName()}" has an ancestor cycle through "${ancestor.getName()}"`,
          );
        walked.add(ancestor);
        const mapped: AutoMovieHumanoidBone | undefined =
          slotByNode.get(ancestor);
        if (mapped !== undefined) {
          parent = mapped;
          break;
        }
        helpers.push(ancestor);
        ancestor = parentNode.get(ancestor);
      }
      let rest: IAutoMovieTransform = nodeTransform(node);
      if (parent !== null)
        for (const helper of helpers)
          rest = composeLocalTransform(nodeTransform(helper), rest);
      bones.push({ bone: slot, parent, rest, constraint: null });
    }
    return { id: skeletonId, bones };
  }
}

/*
 * A node's local translation, rotation and scale as one TRS record.
 */
function nodeTransform(node: Node): IAutoMovieTransform {
  const t: vec3 = node.getTranslation();
  const r: vec4 = node.getRotation();
  const s: vec3 = node.getScale();
  return {
    translation: { x: t[0], y: t[1], z: t[2] },
    rotation: { x: r[0], y: r[1], z: r[2], w: r[3] },
    scale: { x: s[0], y: s[1], z: s[2] },
  };
}

type AutoMovieNodeTrackPath = "translation" | "rotation" | "scale" | "weights";

/*
 * Map each item to its decimal list index.
 */
function indexIds<T>(items: T[]): Map<T, string> {
  const map: Map<T, string> = new Map<T, string>();
  items.forEach((item: T, i: number): void => {
    map.set(item, `${i}`);
  });
  return map;
}

function kindOf(node: Node, joints: Set<Node>): AutoMovieNodeKind {
  return joints.has(node)
    ? "bone"
    : node.getMesh() !== null
      ? "mesh"
      : node.getCamera() !== null
        ? "camera"
        : "group";
}

function toTrack(
  channel: AnimationChannel,
  idByNode: Map<Node, string>,
): IAutoMovieTrack {
  const target: Node | null = channel.getTargetNode();
  if (target === null) throw new Error("animation channel must target a node");
  const targetId: string = idByNode.get(target)!;
  function fail(message: string): never {
    throw new Error(`animation channel for node "${targetId}" ${message}`);
  }

  const targetPath: string | null = channel.getTargetPath();
  if (targetPath === null || Object.hasOwn(COMPONENTS, targetPath) === false)
    return fail(
      `target path must be translation, rotation, scale, or weights, but was ${JSON.stringify(targetPath)}`,
    );
  const path: AutoMovieNodeTrackPath = targetPath as AutoMovieNodeTrackPath;

  const sampler: AnimationSampler | null = channel.getSampler();
  if (sampler === null) return fail("must have a sampler");
  const input: Accessor | null = sampler.getInput();
  if (input === null) return fail("must have input times");
  const output: Accessor | null = sampler.getOutput();
  if (output === null) return fail("must have output values");

  const times: number[] | null = accessorValues(input);
  if (times === null) return fail("input times must have data");
  if (times.length === 0) return fail("input times must not be empty");
  const values: number[] | null = accessorValues(output);
  if (values === null) return fail("output values must have data");
  if (values.length === 0) return fail("output values must not be empty");

  // glTF reads an absent interpolation as LINEAR; a sampler built in code
  // without one reports `undefined` despite the declared string type.
  const rawInterpolation: string =
    (sampler.getInterpolation() as string | undefined) ?? "LINEAR";
  const interpolation: AutoMovieInterpolation | undefined = Object.hasOwn(
    INTERPOLATIONS,
    rawInterpolation,
  )
    ? INTERPOLATIONS[rawInterpolation]
    : undefined;
  if (interpolation === undefined)
    return fail(
      `interpolation must be LINEAR, STEP, or CUBICSPLINE, but was ${JSON.stringify(rawInterpolation)}`,
    );

  for (let i: number = 0; i < times.length; ++i)
    if (times[i]! < 0 || (i > 0 && times[i]! <= times[i - 1]!))
      return fail(
        `input times must be non-negative and strictly increasing, but key ${i} is ${times[i]}`,
      );

  const perKeyframeGroup: number =
    times.length * (interpolation === "cubicspline" ? 3 : 1);
  const fixed: number | null = COMPONENTS[path];
  if (fixed !== null) {
    const expected: number = perKeyframeGroup * fixed;
    if (values.length !== expected)
      return fail(
        `${path} output values length must be ${expected}, but was ${values.length}`,
      );
  } else if (values.length % perKeyframeGroup !== 0)
    return fail(
      `weights output values length must be a multiple of ${perKeyframeGroup}, but was ${values.length}`,
    );

  return {
    channel: { kind: "node", node: targetId, path },
    times,
    values,
    interpolation,
  };
}
