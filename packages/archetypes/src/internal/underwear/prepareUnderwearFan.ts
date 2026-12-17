import type { IGarmentWearerTopology } from "../garment-coverage/IGarmentWearerTopology";
import type { UnderwearPlane } from "./UnderwearPlane";

/**
 * Cache the skin triangles incident to each clipped anchor. A vertex
 * inherits its whole fan, an interior edge point only the faces sharing
 * both of its physical endpoints. A cut can omit one of those faces.
 */
export function prepareUnderwearFan(
  fan: Pick<IGarmentWearerTopology, "points" | "faces">,
  anchors: readonly number[],
  blends: ArrayLike<number>,
) {
  const heads: Int32Array = new Int32Array(fan.points).fill(-1);
  const next: Int32Array = new Int32Array(blends.length);
  const other: Int32Array = new Int32Array(blends.length);
  for (let i: number = 0; i < blends.length; ++i) {
    const t: number = blends[i]!;
    const a: number = anchors[2 * i]! / 3;
    const b: number = anchors[2 * i + 1]! / 3;
    const first: number = t === 1 ? b : a;
    next[i] = heads[first]!;
    heads[first] = i;
    other[i] = t === 0 || t === 1 || a === b ? 0 : b;
  }
  const { faces } = fan;
  const starts: Uint32Array = new Uint32Array(faces.length / 3 + 1);
  const ids: number[] = [];
  for (let i: number = 0; i < faces.length; i += 3) {
    for (let j: number = i; j < i + 3; ++j)
      for (let k: number = heads[faces[j]!]!; k >= 0; k = next[k]!) {
        const b: number = other[k]!;
        if (
          b === 0 ||
          b === faces[i] ||
          b === faces[i +
          1] ||
          b === faces[i +
          2]
        )
          ids.push(3 * k);
      }
    starts[i / 3 + 1] = ids.length;
  }
  const offsets: Uint32Array = Uint32Array.from(ids);
  const planes: Float64Array = new Float64Array(faces.length);
  function record(face: number, x: number, y: number, z: number): void {
    if (starts[face] === starts[face + 1]) return;
    const length: number = Math.sqrt(x * x + y * y + z * z);
    planes[3 * face] = length > 0 ? x / length : 0;
    planes[3 * face + 1] = length > 0 ? y / length : 0;
    planes[3 * face + 2] = length > 0 ? z / length : 0;
  }
  function visit(emit: UnderwearPlane): void {
    for (let face: number = 0; face + 1 < starts.length; ++face) {
      const x: number = planes[3 * face]!;
      const y: number = planes[3 * face + 1]!;
      const z: number = planes[3 * face + 2]!;
      if (x === 0 && y === 0 && z === 0) continue;
      for (let j: number = starts[face]!; j < starts[face + 1]!; ++j)
        emit(offsets[j]!, x, y, z, 1);
    }
  }
  return { record, visit };
}
