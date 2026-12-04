import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import type { Document, Node, Skin } from "@gltf-transform/core";

import { composeLocalTransform } from "../gltf/rig/composeLocalTransform";
import { humanoidBoneOfName } from "../gltf/rig/humanoidBoneOfName";
import { readGltfNodeTransform } from "./readGltfNodeTransform";

/** Read mapped humanoid joints from every glTF skin in document order.
 *
 * The first claimant of each slot keeps it. Unmapped helpers below the
 * mapped root contribute to relative rest transforms. Scene-level ancestors
 * stay with the imported object. A missing hips slot returns null.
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
    let rest: IAutoMovieTransform = readGltfNodeTransform(node);
    if (parent !== null)
      for (const helper of helpers)
        rest = composeLocalTransform(readGltfNodeTransform(helper), rest);
    bones.push({ bone: slot, parent, rest, constraint: null });
  }
  return { id: skeletonId, bones };
}
