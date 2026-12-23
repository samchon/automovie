import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import type { Accessor, Document, Node, Skin } from "@gltf-transform/core";

import type { IAutoMovieDocumentSkeleton } from "../../document/IAutoMovieDocumentSkeleton";
import type { ISplitNodeMatrix } from "../gltf/scene/ISplitNodeMatrix";
import { splitNodeMatrix } from "../gltf/scene/splitNodeMatrix";
import { indexGltfParents } from "./indexGltfParents";
import { readGltfNodeTransform } from "./readGltfNodeTransform";

/**
 * Reads the joints of every skin with their tree, rest and bind.
 *
 * @reference Khronos glTF 2.0 specification, sections 3.5 "Nodes and Hierarchy" and
 *   3.7.3 "Skins". `modules/gltf/structures/gltf_skeleton.cpp` in Godot at
 *   7c97c29779 reads any skeleton in the same way.
 */
export function readGltfSkeletons(doc: Document): IAutoMovieDocumentSkeleton[] {
  const nodes: Node[] = doc.getRoot().listNodes();
  const parents: Map<Node, Node> = indexGltfParents(nodes);
  const places: Map<Node, number> = new Map<Node, number>(
    nodes.map((node: Node, place: number): [Node, number] => [node, place]),
  );
  return doc
    .getRoot()
    .listSkins()
    .map((skin: Skin, index: number): IAutoMovieDocumentSkeleton => {
      const joints: Node[] = skin.listJoints();
      const slots: Map<Node, number> = new Map<Node, number>(
        joints.map((joint: Node, slot: number): [Node, number] => [joint, slot]),
      );
      if (slots.size !== joints.length)
        throw new Error(`glTF skin ${index} lists a joint twice.`);
      const binds: Accessor | null = skin.getInverseBindMatrices();
      if (
        binds !== null &&
        (binds.getType() !== "MAT4" || binds.getCount() < joints.length)
      )
        throw new Error(
          `glTF skin ${index} needs one inverse bind matrix for each of its ${joints.length} joints.`,
        );
      return {
        index,
        name: skin.getName() === "" ? null : skin.getName(),
        joints: joints.map(
          (joint: Node, slot: number): IAutoMovieDocumentSkeleton.IJoint => ({
            node: places.get(joint)!,
            name: joint.getName() === "" ? null : joint.getName(),
            ...readRest(joint, parents, slots),
            inverseBind:
              binds === null
                ? AutoMovieGeometryMatrix4.identity()
                : binds.getElement(slot, []),
          }),
        ),
      };
    });
}

/** Multiplies the nodes from below the nearest joint above down to the joint. */
function readRest(
  joint: Node,
  parents: ReadonlyMap<Node, Node>,
  slots: ReadonlyMap<Node, number>,
): Pick<IAutoMovieDocumentSkeleton.IJoint, "parent" | "rest" | "matrix"> {
  let above: Node | undefined = parents.get(joint);
  let product: number[] | null = null;
  while (above !== undefined && slots.has(above) === false) {
    product = AutoMovieGeometryMatrix4.multiply(
      [...above.getMatrix()],
      product ?? [...joint.getMatrix()],
    );
    above = parents.get(above);
  }
  const parent: number | null = above === undefined ? null : slots.get(above)!;
  // A joint right below its parent keeps the parts the file states.
  if (product === null)
    return { parent, rest: readGltfNodeTransform(joint), matrix: null };
  const { transform, exact }: ISplitNodeMatrix = splitNodeMatrix(product);
  return { parent, rest: transform, matrix: exact ? null : product };
}
