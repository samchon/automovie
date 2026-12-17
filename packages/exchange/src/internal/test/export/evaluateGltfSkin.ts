import type { Accessor, Node, Primitive, PrimitiveTarget, Skin } from "@gltf-transform/core";

/**
 * Pose a reimported skinned node in world space from its own accessors.
 *
 * Applies the node's morph weights to the first primitive, then linear blend
 * skinning with each joint's world matrix and inverse bind. As the glTF
 * specification requires, the skinned node's own transform is ignored.
 */
export function evaluateGltfSkin(node: Node): Float64Array {
  const skin: Skin | null = node.getSkin();
  if (!skin) throw new Error("The node has no skin.");
  const primitive: Primitive = node.getMesh()!.listPrimitives()[0]!;
  const position: Accessor = primitive.getAttribute("POSITION")!;
  const joints: Accessor = primitive.getAttribute("JOINTS_0")!;
  const influences: Accessor = primitive.getAttribute("WEIGHTS_0")!;
  const inverse: Accessor = skin.getInverseBindMatrices()!;
  const morph: number[] = node.getWeights().length ? node.getWeights() : node.getMesh()!.getWeights();
  const deltas: (Accessor | null)[] = primitive.listTargets().map(
    (target: PrimitiveTarget): Accessor | null => target.getAttribute("POSITION"),
  );
  const palette: number[][] = skin.listJoints().map((joint: Node, index: number): number[] =>
    multiply(Array.from(joint.getWorldMatrix()), inverse.getElement(index, [])));
  const result: Float64Array = new Float64Array(3 * position.getCount());
  const point: number[] = [];
  const delta: number[] = [];
  const slots: number[] = [];
  const weights: number[] = [];
  for (let vertex: number = 0; vertex < position.getCount(); ++vertex) {
    position.getElement(vertex, point);
    for (const [slot, accessor] of deltas.entries()) {
      const weight: number = morph[slot] ?? 0;
      if (!weight || !accessor) continue;
      accessor.getElement(vertex, delta);
      for (let axis: number = 0; axis < 3; ++axis) point[axis]! += weight * delta[axis]!;
    }
    joints.getElement(vertex, slots);
    influences.getElement(vertex, weights);
    for (const [slot, weight] of weights.entries()) {
      if (!weight) continue;
      const matrix: number[] = palette[slots[slot]!]!;
      for (let axis: number = 0; axis < 3; ++axis)
        result[3 * vertex + axis]! += weight * (matrix[axis]! * point[0]! + matrix[4 + axis]! * point[1]! +
          matrix[8 + axis]! * point[2]! + matrix[12 + axis]!);
    }
  }
  return result;
}

/** Column-major 4x4 product. */
function multiply(a: readonly number[], b: readonly number[]): number[] {
  const out: number[] = new Array<number>(16).fill(0);
  for (let column: number = 0; column < 4; ++column)
    for (let row: number = 0; row < 4; ++row)
      for (let k: number = 0; k < 4; ++k) out[4 * column + row]! += a[4 * k + row]! * b[4 * column + k]!;
  return out;
}
