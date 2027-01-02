import type {
  IAutoMovieClip,
  IAutoMovieNode,
  IAutoMovieTrack,
} from "@automovie/interface";
import type {
  Accessor,
  Animation,
  AnimationChannel,
  Camera,
  Document,
  Mesh,
  Node,
  Root,
  Skin,
} from "@gltf-transform/core";

import type { AutoMovieIngestDocument } from "../../document/AutoMovieIngestDocument";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { ImportFault } from "../fault/ImportFault";
import { takePart } from "../fault/takePart";
import { findUnorderedGltfKeyframe } from "../gltf/animation/findUnorderedGltfKeyframe";
import { prepareAnimationClock } from "../gltf/animation/prepareAnimationClock";
import { readGltfClipDuration } from "../gltf/animation/readGltfClipDuration";
import { accessorValues } from "./accessorValues";
import { indexGltfParents } from "./indexGltfParents";
import { indexIds } from "./indexIds";
import { readGltfNodeTransform } from "./readGltfNodeTransform";
import { toTrack } from "./toTrack";

/**
 * Convert a parsed glTF document into SDK nodes and animation tracks.
 *
 * A loop of nodes is opened at one of them, and a channel that breaks the format is
 * left out. Findings name both.
 */
export function ingestGltfDocument(
  doc: Document,
): AutoMovieIngestDocument.IResult {
  const root: Root = doc.getRoot();
  const gltfNodes: Node[] = root.listNodes();
  const findings: IAutoMovieGltfInspection.IFinding[] = [];

  const idByNode: Map<Node, string> = new Map<Node, string>();
  const indexByNode: Map<Node, number> = new Map<Node, number>();
  gltfNodes.forEach((node: Node, i: number): void => {
    idByNode.set(node, `node_${i}`);
    indexByNode.set(node, i);
  });

  const parentByNode: Map<Node, Node> = indexGltfParents(
    gltfNodes,
    (node: Node): void => {
      findings.push({
        path: `nodes[${indexByNode.get(node) ?? -1}]`,
        reason: "The node lies below itself. It was read as a root.",
      });
    },
  );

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
        transform: readGltfNodeTransform(node),
        mesh: mesh !== null ? meshIds.get(mesh)! : null,
        camera: camera !== null ? cameraIds.get(camera)! : null,
        light: null,
        skin: skin !== null ? skinIds.get(skin)! : null,
      };
    },
  );

  const clock = prepareAnimationClock((input: Accessor, path: string): number[] => {
    if (input.getType() !== "SCALAR" || input.getComponentType() !== 5126 || input.getNormalized())
      throw new ImportFault(path, "Key times must be a float SCALAR accessor.");
    const times: number[] | null = accessorValues(input);
    if (!times?.length) throw new ImportFault(path, "Its sampler has no key times.");
    const unordered: number = findUnorderedGltfKeyframe(times);
    if (unordered !== -1)
      throw new ImportFault(path,
        `Key ${unordered} is at ${times[unordered]}, but key times must start from zero on and rise.`);
    return times;
  });
  const clips: IAutoMovieClip[] = root
    .listAnimations()
    .map((anim: Animation, i: number): IAutoMovieClip => {
      const moved: Set<string> = new Set();
      const tracks: IAutoMovieTrack[] = anim
        .listChannels()
        .flatMap((
          channel: AnimationChannel,
          place: number,
        ): IAutoMovieTrack[] =>
          takePart(
            findings,
            (): IAutoMovieTrack[] => [
              toTrack(
                channel,
                idByNode,
                clock,
                i,
                moved,
                `animations[${i}].channels[${place}]`,
                findings,
              ),
            ],
            [],
            "The channel was left out.",
          ),
        );
      return {
        id: `clip_${i}`,
        name: anim.getName() === "" ? null : anim.getName(),
        duration: readGltfClipDuration(tracks),
        loop: "none",
        tracks,
      };
    });

  return { nodes, clips, ...(findings.length === 0 ? {} : { findings }) };
}
