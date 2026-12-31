import { AutoMovieGeometryMeshCrossingQuery } from "@automovie/geometry";

type Inspect = ReturnType<typeof AutoMovieGeometryMeshCrossingQuery.prepareSelf>;

interface IClearance {
  readonly inspect: Inspect;
  readonly crossings: ReturnType<Inspect>["crossings"];
  readonly positions: number[];
  readonly indices: number[];
  readonly obstructed?: (a: number, b: number, c: number) => boolean;
}

/**
 * Find obstructed guide triangles before committing the skin diagonals.
 * A positive oriented area alone does not exclude a blade passing
 * through another sheet. Preserve physical IDs even at closed margins.
 * The same query serves the final mesh while its positions and ordered
 * indices agree with this drawing.
 */
export function prepareHumanContourClearance(
  guide: Uint32Array,
  px: Float64Array,
  py: Float64Array,
  pz: Float64Array,
  count: number,
  orientation: number,
  partners?: Int32Array,
): IClearance {
  const positions: number[] = new Array<number>(3 * count);
  const indices: number[] = Array.from(guide);
  for (let v: number = 0; v < count; ++v) {
    positions[3 * v] = pz[v]! * 0.001;
    positions[3 * v + 1] = py[v]! * 0.001;
    positions[3 * v + 2] = px[v] === 0 ? 0 : -px[v]! * 0.001;
  }
  if (orientation < 0) {
    for (let i: number = 0; i < guide.length; i += 3) {
      indices[i + 1] = guide[i + 2]!;
      indices[i + 2] = guide[i + 1]!;
    }
  }
  const inspect: Inspect = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
    positions, indices, normals: null, uvs: null, skin: null,
    physicalVertices: {
      sources: [{ domain: "construction", id: 0, count }],
      vertices: Array.from({ length: count }, (_, i) => i),
    },
  });
  const { crossings } = inspect(positions);
  if (crossings.length === 0) return { positions, indices, inspect, crossings };
  // Key by the smallest ID and the remaining unordered pair. A single
  // cubic integer key would exceed exact integer range on dense figures.
  const blocked: Map<number, Set<number>> = new Map();
  const mark = (a: number, b: number, c: number): void => {
    const lo: number = Math.min(a, b, c);
    const hi: number = Math.max(a, b, c);
    let set: Set<number> | undefined = blocked.get(lo);
    if (!set) blocked.set(lo, set = new Set());
    set.add((a + b + c - lo - hi) * count + hi);
  };
  for (const { triangle, other } of crossings) {
    for (const face of [triangle, other]) {
      const a: number = guide[3 * face]!, b: number = guide[3 * face + 1]!, c: number = guide[3 * face + 2]!;
      mark(a, b, c);
      if (partners) mark(partners[a]!, partners[b]!, partners[c]!);
    }
  }
  const obstructed = (a: number, b: number, c: number): boolean => {
    const lo: number = Math.min(a, b, c);
    const set: Set<number> | undefined = blocked.get(lo);
    if (!set) return false;
    const hi: number = Math.max(a, b, c);
    return set.has((a + b + c - lo - hi) * count + hi);
  };
  return { positions, indices, inspect, crossings, obstructed };
}
