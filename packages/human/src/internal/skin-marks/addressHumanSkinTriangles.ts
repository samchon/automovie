import { AutoMovieGeometryRandom } from "@automovie/geometry";
/**
 * Key listed triangles by their corners' material coordinates and order their
 * corners canonically.
 *
 * A mark stream needs an address that names the same anatomical place however
 * the mesh numbers its vertices, orders its triangles or rotates a triangle's
 * corners. Each corner is hashed from its owner's name and the exact binary64
 * bits of its station and phase, so the address follows the shape-invariant
 * material coordinates rather than any index. Corners are then sorted by
 * their hashes and the triangle's key hashes the sorted three, so both the
 * key and the canonical corner order are invariant under corner rotation and
 * reflection.
 *
 * Hashing uses the Philox4x32-10 bijection of Salmon et al. (2011, "Parallel
 * random numbers: as easy as 1, 2, 3", SC11) as a compression step: the
 * first block absorbs the owner hash and station, the second absorbs the
 * phase by exclusive or. Two distinct corners or triangles collide in the
 * kept 64 bits with probability near 2^-64 per pair. Corners with equal
 * material coordinates fall back to their rest positions and then to mesh
 * order; such corners coincide, so the fallback never moves a placed point.
 *
 * @param coordinates Flat `[owner, station, phase]` per vertex.
 * @param owners Surface owner names by owner index.
 * @param positions Flat rest positions, metres, used only to break ties.
 * @param corners Triangle vertex indices, three per triangle.
 * @param triangles Triangle numbers to key.
 * @param key Receives two words, low then high, per listed triangle.
 * @param slots Receives the mesh corner slot of each canonical corner, three
 *   per listed triangle.
 * @throws RangeError For a corner whose owner index names no owner.
 */
export function addressHumanSkinTriangles(
  coordinates: ArrayLike<number>,
  owners: readonly string[],
  positions: Float64Array,
  corners: Int32Array,
  triangles: Int32Array,
  key: Uint32Array,
  slots: Uint8Array,
): void {
  const ownerWords: Uint32Array = new Uint32Array(2 * owners.length);
  const encoder: TextEncoder = new TextEncoder();
  for (let o: number = 0; o < owners.length; ++o) {
    const hex: string = AutoMovieGeometryRandom.hashFnv1a64(
      encoder.encode(owners[o]!),
    );
    ownerWords[2 * o] = Number.parseInt(hex.slice(8), 16);
    ownerWords[2 * o + 1] = Number.parseInt(hex.slice(0, 8), 16);
  }
  // Little-endian words of a binary64, identical on every host.
  const bits: DataView = new DataView(new ArrayBuffer(16));
  const vertexCount: number = positions.length / 3;
  const hashed: Uint8Array = new Uint8Array(vertexCount);
  const vertexKey: Uint32Array = new Uint32Array(2 * vertexCount);
  const block: [number, number, number, number] = [0, 0, 0, 0];

  function hashVertex(v: number): void {
    if (hashed[v] === 1) return;
    const owner: number = coordinates[3 * v]!;
    if (!Number.isInteger(owner) || owner < 0 || owner >= owners.length)
      throw new RangeError(
        `prepareHumanSkinMarks: vertex ${v} names no surface owner`,
      );
    const station: number = coordinates[3 * v + 1]!;
    const phase: number = coordinates[3 * v + 2]!;
    // Signed zeros name one coordinate.
    bits.setFloat64(0, station === 0 ? 0 : station, true);
    bits.setFloat64(8, phase === 0 ? 0 : phase, true);
    block[0] = ownerWords[2 * owner]!;
    block[1] = ownerWords[2 * owner + 1]!;
    block[2] = bits.getUint32(0, true);
    block[3] = bits.getUint32(4, true);
    const first: [number, number, number, number] =
      AutoMovieGeometryRandom.philox4x32(block, ADDRESS_KEY);
    block[0] = first[0] ^ bits.getUint32(8, true);
    block[1] = first[1] ^ bits.getUint32(12, true);
    block[2] = first[2];
    block[3] = first[3];
    const second: [number, number, number, number] =
      AutoMovieGeometryRandom.philox4x32(block, ADDRESS_KEY);
    vertexKey[2 * v] = second[0];
    vertexKey[2 * v + 1] = second[1];
    hashed[v] = 1;
  }

  /** Whether vertex `p` strictly precedes vertex `q` in canonical order. */
  function precedes(p: number, q: number): boolean {
    const ph: number = vertexKey[2 * p + 1]!;
    const qh: number = vertexKey[2 * q + 1]!;
    if (ph !== qh) return ph < qh;
    const pl: number = vertexKey[2 * p]!;
    const ql: number = vertexKey[2 * q]!;
    if (pl !== ql) return pl < ql;
    for (let axis: number = 0; axis < 3; ++axis) {
      const pa: number = positions[3 * p + axis]!;
      const qa: number = positions[3 * q + axis]!;
      if (pa !== qa) return pa < qa;
    }
    return false;
  }

  const order: [number, number, number] = [0, 1, 2];
  for (let i: number = 0; i < triangles.length; ++i) {
    const base: number = 3 * triangles[i]!;
    for (let s: number = 0; s < 3; ++s) hashVertex(corners[base + s]!);
    order[0] = 0;
    order[1] = 1;
    order[2] = 2;
    // Stable insertion sort of the three slots by their vertices.
    for (let s: number = 1; s < 3; ++s) {
      const slot: number = order[s]!;
      let j: number = s;
      while (
        j > 0 &&
        precedes(corners[base + slot]!, corners[base + order[j - 1]!]!)
      ) {
        order[j] = order[j - 1]!;
        --j;
      }
      order[j] = slot;
    }
    const a: number = corners[base + order[0]]!;
    const b: number = corners[base + order[1]]!;
    const c: number = corners[base + order[2]]!;
    block[0] = vertexKey[2 * a]!;
    block[1] = vertexKey[2 * a + 1]!;
    block[2] = vertexKey[2 * b]!;
    block[3] = vertexKey[2 * b + 1]!;
    const first: [number, number, number, number] =
      AutoMovieGeometryRandom.philox4x32(block, ADDRESS_KEY);
    block[0] = first[0] ^ vertexKey[2 * c]!;
    block[1] = first[1] ^ vertexKey[2 * c + 1]!;
    block[2] = first[2];
    block[3] = first[3];
    const second: [number, number, number, number] =
      AutoMovieGeometryRandom.philox4x32(block, ADDRESS_KEY);
    key[2 * i] = second[0];
    key[2 * i + 1] = second[1];
    slots[3 * i] = order[0];
    slots[3 * i + 1] = order[1];
    slots[3 * i + 2] = order[2];
  }
}

/**
 * Fixed Philox key of address hashing, the first two words of the fractional
 * hexadecimal digits of pi; a convention that keeps addresses independent of
 * every seed.
 */
const ADDRESS_KEY: readonly [number, number] = [0x243f6a88, 0x85a308d3];
