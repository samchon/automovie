import type {
  AutoMovieInterpolation,
  AutoMovieNodeKind,
  IAutoMovieClip,
  IAutoMovieIngestResult,
  IAutoMovieNode,
  IAutoMovieTrack,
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
} from "@gltf-transform/core";

import { findUnorderedGltfKeyframe } from "../gltf/animation/findUnorderedGltfKeyframe";
import { readGltfClipDuration } from "../gltf/animation/readGltfClipDuration";
import { accessorValues } from "./accessorValues";
import { readGltfNodeTransform } from "./readGltfNodeTransform";

/**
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

export function ingestGltfDocument(doc: Document): IAutoMovieIngestResult {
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
        transform: readGltfNodeTransform(node),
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
        duration: readGltfClipDuration(tracks),
        loop: "none",
        tracks,
      };
    });

  return { nodes, clips };
}

type AutoMovieNodeTrackPath = "translation" | "rotation" | "scale" | "weights";

/**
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

  const unordered: number = findUnorderedGltfKeyframe(times);
  if (unordered !== -1)
    return fail(
      `input times must be non-negative and strictly increasing, but key ${unordered} is ${times[unordered]}`,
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
