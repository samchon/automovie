import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import type { Document, Node, Skin } from "@gltf-transform/core";

import { HUMANOID_RIG } from "../gltf/rig/HUMANOID_RIG";
import { composeLocalTransform } from "../gltf/rig/composeLocalTransform";
import { claimJoints } from "../joint-names/claimJoints";
import { readGltfNodeTransform } from "./readGltfNodeTransform";

/**
 * Reads humanoid slots from glTF skins in document order.
 *
 * The first claimant wins. Rest transforms include intervening helpers below
 * the mapped root. Returns `null` if no joint maps to hips.
 */
export function readGltfHumanoidSkeleton(
  doc: Document,
  skeletonId: string,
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

  const parentNode: Map<Node, Node> = new Map<Node, Node>();
  for (const node of doc.getRoot().listNodes())
    for (const child of node.listChildren()) parentNode.set(child, node);

  // Joints first, in skin order, so each slot's first claimant is the earliest
  // joint. Other nodes only carry the hierarchy.
  const joints: Set<Node> = new Set<Node>(
    skins.flatMap((skin: Skin): Node[] => skin.listJoints()),
  );
  const nodes: Node[] = [
    ...new Set<Node>([...joints, ...doc.getRoot().listNodes()]),
  ];
  const places: Map<Node, number> = new Map<Node, number>(
    nodes.map((node: Node, place: number): [Node, number] => [node, place]),
  );
  refuseCycle(nodes, parentNode);
  const claims: Map<AutoMovieHumanoidBone, number[]> = claimJoints(
    nodes.map((node: Node): string | null =>
      joints.has(node) ? node.getName() : null,
    ),
    nodes.map((node: Node): number | undefined =>
      places.get(parentNode.get(node)!),
    ),
    HUMANOID_RIG,
  );
  if (claims.has("hips") === false) return null;
  const slotByNode: Map<Node, AutoMovieHumanoidBone> = new Map<
    Node,
    AutoMovieHumanoidBone
  >(
    [...claims].map(([bone, [place]]: [AutoMovieHumanoidBone, number[]]): [
      Node,
      AutoMovieHumanoidBone,
    ] => [nodes[place!]!, bone]),
  );

  const bones: IAutoMovieBone[] = [];
  for (const [node, slot] of slotByNode) {
    const helpers: Node[] = [];
    let ancestor: Node | undefined = parentNode.get(node);
    let parent: AutoMovieHumanoidBone | null = null;
    while (ancestor !== undefined) {
      const mapped: AutoMovieHumanoidBone | undefined =
        slotByNode.get(ancestor);
      if (mapped !== undefined) {
        parent = mapped;
        break;
      }
      helpers.push(ancestor);
      ancestor = parentNode.get(ancestor);
    }
    let rest: IAutoMovieTransform = readGltfNodeTransform(node);
    if (parent !== null)
      for (const helper of helpers)
        rest = composeLocalTransform(readGltfNodeTransform(helper), rest);
    bones.push({ bone: slot, parent, rest, constraint: null });
  }
  return { id: skeletonId, bones };
}

/**
 * Refuses a node whose ancestors loop.
 *
 * glTF's node hierarchy is a set of disjoint strict trees (glTF 2.0, section
 * 3.5, "Nodes and Hierarchy"), but glTF-transform's `addChild` does not prevent
 * a loop.
 */
function refuseCycle(
  nodes: readonly Node[],
  parentNode: ReadonlyMap<Node, Node>,
): void {
  const rooted: Set<Node> = new Set<Node>();
  for (const node of nodes) {
    const walked: Set<Node> = new Set<Node>();
    let ancestor: Node | undefined = node;
    while (ancestor !== undefined && rooted.has(ancestor) === false) {
      if (walked.has(ancestor))
        throw new Error(
          `glTF node "${node.getName()}" has an ancestor cycle through "${ancestor.getName()}"`,
        );
      walked.add(ancestor);
      ancestor = parentNode.get(ancestor);
    }
    for (const visited of walked) rooted.add(visited);
  }
}
