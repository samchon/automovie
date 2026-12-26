import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import type { Accessor, Document, Node, Skin } from "@gltf-transform/core";

import type { IAutoMovieDocumentSkeleton } from "../../document/IAutoMovieDocumentSkeleton";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { ISplitNodeMatrix } from "../gltf/scene/ISplitNodeMatrix";
import { splitNodeMatrix } from "../gltf/scene/splitNodeMatrix";
import { indexGltfParents } from "./indexGltfParents";
import { readGltfNodeTransform } from "./readGltfNodeTransform";

/**
 * Reads the joints of every skin with their tree, rest and bind.
 *
 * A loop of nodes is opened at one of them. A joint without a bind matrix gets the
 * identity. The findings of the skeleton say so. A document keeps a joint once that its
 * file lists twice, which only a surplus of bind matrices shows.
 *
 * @reference [glTF](https://github.com/KhronosGroup/glTF): nodes, hierarchy and skin bind matrices
 * @reference [Godot](https://github.com/godotengine/godot): skeleton tree and bind extraction
 */
export function readGltfSkeletons(doc: Document): IAutoMovieDocumentSkeleton[] {
  const nodes: Node[] = doc.getRoot().listNodes();
  const opened: Set<Node> = new Set<Node>();
  const parents: Map<Node, Node> = indexGltfParents(
    nodes,
    (node: Node): void => {
      opened.add(node);
    },
  );
  const places: Map<Node, number> = new Map<Node, number>(
    nodes.map((node: Node, place: number): [Node, number] => [node, place]),
  );
  return doc
    .getRoot()
    .listSkins()
    .map((skin: Skin, index: number): IAutoMovieDocumentSkeleton => {
      const findings: IAutoMovieGltfInspection.IFinding[] = [];
      const joints: Node[] = skin.listJoints();
      const slots: Map<Node, number> = new Map<Node, number>();
      const roots: Set<Node> = new Set<Node>();
      joints.forEach((joint: Node, slot: number): void => {
        slots.set(joint, slot);
        let root: Node = joint;
        if (opened.size !== 0)
          while (parents.has(root)) root = parents.get(root)!;
        if (opened.has(root)) roots.add(root);
      });
      for (const root of roots)
        findings.push({
          path: `nodes[${places.get(root)!}]`,
          reason: "The node lies below itself. It was read as a root.",
        });
      const binds: Accessor | null = skin.getInverseBindMatrices();
      const bound: number =
        binds === null || binds.getType() !== "MAT4" ? 0 : binds.getCount();
      if (binds !== null && bound < joints.length)
        findings.push({
          path: `skins[${index}].inverseBindMatrices`,
          reason: `Only ${bound} of ${joints.length} joints have a bind matrix. The others got the identity.`,
        });
      else if (bound > joints.length)
        findings.push({
          path: `skins[${index}].inverseBindMatrices`,
          reason: `${bound} matrices stand for ${joints.length} joints. They were taken in order, which is wrong behind a joint that the file lists twice.`,
        });
      return {
        index,
        name: skin.getName() === "" ? null : skin.getName(),
        joints: joints.map(
          (joint: Node, slot: number): IAutoMovieDocumentSkeleton.IJoint => {
            const nodeIndex: number = places.get(joint)!;
            let inverseBind: number[] =
              slot < bound
                ? binds!.getElement(slot, [])
                : AutoMovieGeometryMatrix4.identity();
            if (!inverseBind.every(Number.isFinite)) {
              findings.push({
                path: `skins[${index}].inverseBindMatrices[${slot}]`,
                reason:
                  "The inverse bind matrix holds a non-finite number. The identity matrix was used.",
              });
              inverseBind = AutoMovieGeometryMatrix4.identity();
            }
            return {
              node: nodeIndex,
              name: joint.getName() === "" ? null : joint.getName(),
              ...readRest(
                joint,
                nodeIndex,
                index,
                slot,
                parents,
                slots,
                findings,
              ),
              inverseBind,
            };
          },
        ),
        ...(findings.length === 0 ? {} : { findings }),
      };
    });
}

/** Multiplies the nodes from below the nearest joint above down to the joint. */
function readRest(
  joint: Node,
  nodeIndex: number,
  skinIndex: number,
  slot: number,
  parents: ReadonlyMap<Node, Node>,
  slots: ReadonlyMap<Node, number>,
  findings: IAutoMovieGltfInspection.IFinding[],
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
    return {
      parent,
      rest: readGltfNodeTransform(joint, `nodes[${nodeIndex}]`, findings),
      matrix: null,
    };
  if (!product.every(Number.isFinite)) {
    findings.push({
      path: `skins[${skinIndex}].joints[${slot}]`,
      reason:
        "The composed joint rest transform holds a non-finite number. The identity transform was used.",
    });
    return {
      parent,
      rest: {
        translation: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      matrix: null,
    };
  }
  const { transform, exact }: ISplitNodeMatrix = splitNodeMatrix(product);
  return { parent, rest: transform, matrix: exact ? null : product };
}
