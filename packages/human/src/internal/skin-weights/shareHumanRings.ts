import type { IHumanSkinRings } from "./IHumanSkinRings";

/**
 * Take the share of every other part of the body from the skin of a ring.
 *
 * The bones of its own part go on dividing the skin among themselves as they did. A ring that followed one bone alone would be
 * a stiff band in a trunk whose skin blends from bone to bone there, and would show as a line across the back.
 *
 * Where the skin follows one part alone already, a ring changes nothing, so these vertices are known as well.
 *
 * @param palette The joint of each row of `weights`.
 * @param parents The bone that each bone rides.
 * @param weights How far each vertex follows each joint without the rings.
 * @param resolution The least share that counts.
 * @returns The shares of the joints at each vertex that is known, which add up to one.
 */
export function shareHumanRings(
  { limbs, bones }: IHumanSkinRings, palette: readonly string[], parents: ReadonlyMap<string, string | null>,
  weights: readonly ArrayLike<number>[], resolution: number,
): ReadonlyMap<number, ReadonlyMap<number, number>> {
  const known: Map<number, Map<number, number>> = new Map();
  if (weights.length === 0) return known;
  const vertexCount: number = weights[0]!.length;
  if (vertexCount === 0) return known;

  const limbIndex: ReadonlyMap<string, number> = new Map(
    limbs.map((bone, i): [string, number] => [bone, i + 1]),
  );
  /** Part ordinal: 0 for trunk, 1..limbs.length for each limb. */
  const partOf = (bone: string): number => {
    for (
      let one: string | null = bone;
      one !== null;
      one = parents.get(one) ?? null
    ) {
      const hit: number | undefined = limbIndex.get(one);
      if (hit !== undefined) return hit;
    }
    return 0;
  };
  const partCount: number = limbs.length + 1;
  const slotOf: ReadonlyMap<string, number> = new Map(
    palette.map((bone, slot): [string, number] => [bone, slot]),
  );
  const partOfSlot: Int32Array = new Int32Array(weights.length);
  for (let slot: number = 0; slot < weights.length; ++slot)
    partOfSlot[slot] = partOf(palette[slot]!);

  // Accumulate per-part weight sums in slot-major order (sequential over each bone column).
  const partSums: readonly Float64Array[] = Array.from(
    { length: partCount },
    () => new Float64Array(vertexCount),
  );
  for (let slot: number = 0; slot < weights.length; ++slot) {
    const col: ArrayLike<number> = weights[slot]!;
    const sum: Float64Array = partSums[partOfSlot[slot]!]!;
    for (let v: number = 0; v < vertexCount; ++v) sum[v] = sum[v]! + col[v]!;
  }

  const threshold: number = 1 - resolution;
  const chosenPart: Int32Array = new Int32Array(vertexCount).fill(-1);
  const chosenWhole: Float64Array = new Float64Array(vertexCount);
  const firstSlot: Int32Array = new Int32Array(vertexCount).fill(-1);
  const knownMaps: (Map<number, number> | undefined)[] = new Array(vertexCount);
  const knownVertices: number[] = [];
  for (let v: number = 0; v < vertexCount; ++v) {
    const bone: string | undefined = bones.get(v);
    if (bone !== undefined) {
      const part: number = partOf(bone);
      chosenPart[v] = part;
      chosenWhole[v] = partSums[part]![v]!;
      knownVertices.push(v);
    } else {
      for (let part: number = 0; part < partCount; ++part) {
        const sum: number = partSums[part]![v]!;
        if (sum > threshold) {
          chosenPart[v] = part;
          chosenWhole[v] = sum;
          knownVertices.push(v);
          break;
        }
      }
    }
  }

  // Populate normalized shares in slot-major order (ascending slot order per vertex).
  // Vertices whose entire chosen-part weight comes from a single bone reuse one
  // shared read-only unit map per slot instead of allocating a Map per vertex.
  const unitMaps: (Map<number, number> | undefined)[] = new Array(weights.length);
  const firstWeight: Float64Array = new Float64Array(vertexCount);
  for (let slot: number = 0; slot < weights.length; ++slot) {
    const part: number = partOfSlot[slot]!;
    const col: ArrayLike<number> = weights[slot]!;
    for (let v: number = 0; v < vertexCount; ++v) {
      if (chosenPart[v] !== part) continue;
      const w: number = col[v]!;
      if (!(w > 0)) continue;
      const prior: number = firstSlot[v]!;
      if (prior === -1) {
        firstSlot[v] = slot;
        firstWeight[v] = w;
      } else {
        let map: Map<number, number> | undefined = knownMaps[v];
        const whole: number = chosenWhole[v]!;
        if (map === undefined) {
          map = new Map([[prior, firstWeight[v]! / whole]]);
          knownMaps[v] = map;
        }
        map.set(slot, w / whole);
      }
    }
  }

  const unitMapOf = (slot: number): Map<number, number> => {
    let map: Map<number, number> | undefined = unitMaps[slot];
    if (map === undefined) {
      map = new Map([[slot, 1]]);
      unitMaps[slot] = map;
    }
    return map;
  };
  for (let i: number = 0; i < knownVertices.length; ++i) {
    const v: number = knownVertices[i]!;
    const multi: Map<number, number> | undefined = knownMaps[v];
    if (multi !== undefined) {
      known.set(v, multi);
      continue;
    }
    const single: number = firstSlot[v]!;
    if (single >= 0) {
      const normalized: number = firstWeight[v]! / chosenWhole[v]!;
      known.set(
        v,
        normalized === 1 ? unitMapOf(single) : new Map([[single, normalized]]),
      );
      continue;
    }
    // A ring vertex with zero heat on its own part falls back to its assigned bone.
    const assigned: string | undefined = bones.get(v);
    known.set(
      v,
      assigned !== undefined ? unitMapOf(slotOf.get(assigned)!) : new Map(),
    );
  }
  return known;
}
