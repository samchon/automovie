import type { AutoMovieNodeKind } from "@automovie/interface";
import type { Node } from "@gltf-transform/core";

/** Classify a node using its attachments and membership in a skin. */
export function kindOf(node: Node, joints: Set<Node>): AutoMovieNodeKind {
  return joints.has(node)
    ? "bone"
    : node.getMesh() !== null
      ? "mesh"
      : node.getCamera() !== null
        ? "camera"
        : "group";
}
