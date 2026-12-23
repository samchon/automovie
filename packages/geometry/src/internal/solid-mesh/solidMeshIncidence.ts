import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";


/**
 * Read the edge incidence of every triangle a mesh holds now.
 *
 * The mesh's ledger keeps what it read: it finds the first index where the
 * buffer differs from its copy (a checkpoint restore truncates it), takes back
 * the triangles read from there, and reads the buffer's triangles from there.
 * Only changed triangles cost string keys. Track the largest index during
 * the same scan so a face can exclude new vertices from prior incidence.
 */
export function solidMeshIncidence(
  mesh: IAutoMovieSolidMesh.IMesh,
): [ledger: IAutoMovieSolidMesh.ILedger, largest: number] {
  const ledger: IAutoMovieSolidMesh.ILedger = mesh.ledger ?? {
    seen: [],
    occupied: new Set(),
    pairs: new Map(),
    directed: new Map(),
  };
  const { seen, occupied, pairs, directed }: IAutoMovieSolidMesh.ILedger =
    ledger;
  const indices: readonly number[] = mesh.indices;
  const indexCount: number = indices.length;
  const seenCount: number = seen.length;
  const common: number = seenCount < indexCount ? seenCount : indexCount;
  let same: number = 0;
  let largest: number = -1;
  while (same < common && seen[same] === indices[same]) {
    const v: number = seen[same]!;
    if (v > largest) largest = v;
    ++same;
  }
  same -= same % 3;
  for (let index: number = same; index + 2 < seenCount; index += 3) {
    const i0: number = seen[index]!;
    const i1: number = seen[index + 1]!;
    const i2: number = seen[index + 2]!;
    for (let corner: number = 0; corner < 3; ++corner) {
      const a: number = corner === 0 ? i0 : corner === 1 ? i1 : i2;
      const b: number = corner === 0 ? i1 : corner === 1 ? i2 : i0;
      const key: string = `${a}/${b}`;
      const pair: string = a <= b ? key : `${b}/${a}`;
      const held: number = pairs.get(pair)! - 1;
      if (held === 0) {
        pairs.delete(pair);
        occupied.delete(pair);
      } else pairs.set(pair, held);
      const count: number = directed.get(key)! - 1;
      if (count === 0) directed.delete(key);
      else directed.set(key, count);
    }
  }
  seen.length = same;
  for (let index: number = same; index + 2 < indexCount; index += 3) {
    const i0: number = indices[index]!;
    const i1: number = indices[index + 1]!;
    const i2: number = indices[index + 2]!;
    if (i0 > largest) largest = i0;
    if (i1 > largest) largest = i1;
    if (i2 > largest) largest = i2;
    seen.push(i0, i1, i2);
    for (let corner: number = 0; corner < 3; ++corner) {
      const a: number = corner === 0 ? i0 : corner === 1 ? i1 : i2;
      const b: number = corner === 0 ? i1 : corner === 1 ? i2 : i0;
      const key: string = `${a}/${b}`;
      const pair: string = a <= b ? key : `${b}/${a}`;
      const prevPair: number | undefined = pairs.get(pair);
      if (prevPair === undefined) {
        pairs.set(pair, 1);
        occupied.add(pair);
      } else pairs.set(pair, prevPair + 1);
      const prevDir: number | undefined = directed.get(key);
      directed.set(key, prevDir === undefined ? 1 : prevDir + 1);
    }
  }
  for (let index: number = seen.length; index < indexCount; ++index) {
    const vertex: number = indices[index]!;
    if (vertex > largest) largest = vertex;
    seen.push(vertex);
  }
  return [ledger, largest];
}
