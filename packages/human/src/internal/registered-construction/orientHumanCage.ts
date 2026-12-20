import type { IHumanCage } from "./IHumanCage";

// The first panel is the trunk's upward station crossed with increasing
// phase (+Y cross +Z at front). Carry that exterior across every seam,
// including independently mirrored sections, before subdivision.
export function orientHumanCage(cage: IHumanCage): void {
  const count: number = cage.vertices.length;
  const edge: Map<number, number> = new Map();
  const neighbours: number[][] = cage.faces.map(() => []);
  for (const [i, face] of cage.faces.entries()) {
    if (face.length !== 4 || new Set(face).size !== 4)
      throw new RangeError("Non-quad cage face");
    for (let k = 0; k < 4; ++k) {
      const a: number = face[k]!;
      const b: number = face[(k + 1) % 4]!;
      const key: number = Math.min(a, b) * count + Math.max(a, b);
      const previous: number | undefined = edge.get(key);
      const direction: number = a < b ? 1 : -1;
      if (previous === undefined) edge.set(key, direction * (i + 1));
      else {
        if (!previous) throw new RangeError("Overused cage edge");
        const j: number = Math.abs(previous) - 1;
        const relation: number = -direction * Math.sign(previous);
        neighbours[i]!.push(relation * (j + 1));
        neighbours[j]!.push(relation * (i + 1));
        edge.set(key, 0);
      }
    }
  }
  const parity: Int8Array = new Int8Array(cage.faces.length);
  const queue: number[] = [0];
  parity[0] = 1;
  for (const i of queue) {
    if (neighbours[i]!.length !== 4) throw new RangeError("Open cage boundary");
    for (const link of neighbours[i]!) {
      const j: number = Math.abs(link) - 1;
      const sign: number = Math.sign(link) * parity[i]!;
      if (parity[j] === 0) {
        parity[j] = sign;
        queue.push(j);
      } else if (parity[j] !== sign) throw new RangeError("Non-orientable cage seam");
    }
  }
  if (queue.length !== cage.faces.length) throw new RangeError("Disconnected cage sheets");
  for (const [i, face] of cage.faces.entries()) if (parity[i] === -1) face.reverse();
}
