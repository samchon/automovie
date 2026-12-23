import type {
  IAutoMovieClip,
  IAutoMovieIngestResult,
  IAutoMovieNode,
  IAutoMovieTrack,
} from "@automovie/interface";
import type {
  Animation,
  AnimationChannel,
  Camera,
  Document,
  Mesh,
  Node,
  Root,
  Skin,
} from "@gltf-transform/core";

import { readGltfClipDuration } from "../gltf/animation/readGltfClipDuration";
import { indexIds } from "./indexIds";
import { kindOf } from "./kindOf";
import { readGltfNodeTransform } from "./readGltfNodeTransform";
import { toTrack } from "./toTrack";

/** Convert a parsed glTF document into SDK nodes and animation tracks. */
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
