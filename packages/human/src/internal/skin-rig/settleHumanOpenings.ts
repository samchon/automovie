import { keepHumanOpeningPatches } from "./keepHumanOpeningPatches";
import { trimHumanOpeningRims } from "./trimHumanOpeningRims";

/**
 * Give each opening of a closed skin one patch with a single closed rim.
 *
 * The owner of a vertex is the part that shapes it most. Where a cut leaves the
 * skin at a shallow angle, single vertices change sides. A vertex that changes
 * here takes the row of its closest settled neighbour.
 *
 * @param openings Owners of the surfaces that cuts left. Each needs vertices.
 * @returns The `[owner, station, phase]` rows with settled owners.
 */
export function settleHumanOpenings(
  mesh: {
    readonly positions: ArrayLike<number>;
    readonly indices: ArrayLike<number>;
    readonly coordinates: Float64Array;
    readonly owners: readonly string[];
  },
  openings: readonly string[],
): Float64Array {
  const { positions, indices, owners } = mesh;
  const coordinates: Float64Array = mesh.coordinates.slice();
  const numbers: number[] = owners.map((name) => openings.indexOf(name) + 1);
  const drawn: Int32Array = new Int32Array(coordinates.length / 3);
  for (let v = 0; v < drawn.length; ++v) drawn[v] = numbers[coordinates[3 * v]!]!;
  const labels: Int32Array = drawn.slice();
  keepHumanOpeningPatches(indices, labels);
  trimHumanOpeningRims(indices, labels);
  keepHumanOpeningPatches(indices, labels);

  const pending: Set<number> = new Set();
  const present: Set<number> = new Set();
  for (let v = 0; v < labels.length; ++v) {
    present.add(labels[v]!);
    if (labels[v] !== drawn[v]) pending.add(v);
  }
  openings.forEach((name, i) => {
    if (!present.has(i + 1)) throw new RangeError(`The skin has no opening: ${name}`);
  });
  const near: number[] = [];
  if (pending.size)
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = [indices[t]!, indices[t + 1]!, indices[t + 2]!];
      if (pending.has(a) || pending.has(b) || pending.has(c)) near.push(a, b, b, c, c, a);
    }
  while (pending.size) {
    const closest: Map<number, [source: number, distance: number]> = new Map();
    for (let i = 0; i < near.length; i += 2)
      for (const [v, source] of [[near[i]!, near[i + 1]!], [near[i + 1]!, near[i]!]] as const) {
        if (!pending.has(v) || pending.has(source) || labels[v] !== labels[source]) continue;
        const distance: number = Math.hypot(
          positions[3 * v]! - positions[3 * source]!,
          positions[3 * v + 1]! - positions[3 * source + 1]!,
          positions[3 * v + 2]! - positions[3 * source + 2]!,
        );
        const best: [number, number] | undefined = closest.get(v);
        if (!best || distance < best[1]) closest.set(v, [source, distance]);
      }
    if (!closest.size) throw new RangeError("An opening changed all its vertices.");
    for (const [v, [source]] of closest) {
      coordinates.copyWithin(3 * v, 3 * source, 3 * source + 3);
      pending.delete(v);
    }
  }
  return coordinates;
}
