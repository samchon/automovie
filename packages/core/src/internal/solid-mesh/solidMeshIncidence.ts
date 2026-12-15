import type { IAutoMovieSolidMesh } from "@automovie/interface";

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
  const common: number = Math.min(seen.length, mesh.indices.length);
  let same: number = 0;
  let largest: number = -1;
  while (same < common && seen[same] === mesh.indices[same]) {
    if (seen[same]! > largest) largest = seen[same]!;
    ++same;
  }
  same -= same % 3;
  for (let index: number = same; index < seen.length; index += 3)
    for (let corner: number = 0; corner < 3; corner++) {
      const a: number = seen[index + corner]!;
      const b: number = seen[index + ((corner + 1) % 3)]!;
      const pair: string = `${Math.min(a, b)}/${Math.max(a, b)}`;
      const held: number = pairs.get(pair)! - 1;
      if (held === 0) {
        pairs.delete(pair);
        occupied.delete(pair);
      } else pairs.set(pair, held);
      const key: string = `${a}/${b}`;
      const count: number = directed.get(key)! - 1;
      if (count === 0) directed.delete(key);
      else directed.set(key, count);
    }
  seen.length = same;
  for (let index: number = same; index < mesh.indices.length; index += 3)
    for (let corner: number = 0; corner < 3; corner++) {
      const a: number = mesh.indices[index + corner]!;
      const b: number = mesh.indices[index + ((corner + 1) % 3)]!;
      const pair: string = `${Math.min(a, b)}/${Math.max(a, b)}`;
      const held: number = (pairs.get(pair) ?? 0) + 1;
      pairs.set(pair, held);
      if (held === 1) occupied.add(pair);
      const key: string = `${a}/${b}`;
      directed.set(key, (directed.get(key) ?? 0) + 1);
    }
  for (let index: number = same; index < mesh.indices.length; index++) {
    const vertex: number = mesh.indices[index]!;
    if (vertex > largest) largest = vertex;
    seen.push(vertex);
  }
  return [ledger, largest];
}
