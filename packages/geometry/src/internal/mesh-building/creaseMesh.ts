import type { IAutoMovieMesh } from "@automovie/interface";

/**
 * Cosine of 30 degrees. A drawn curve turns at most 20 degrees from one flat to the next,
 * so faces that meet more steeply meet in an edge.
 */
const CREASE: number = Math.sqrt(3) / 2;

/**
 * Give the faces on the two sides of an edge their own normals and keep the smooth ones.
 *
 * The normal of a corner is the mean of the faces at its place that lean no further than
 * the crease from its own face. Each counts by its cross product over the squares of its
 * two edges there, which reads a rectangle alike whichever way it is halved. A vertex is
 * copied for each different normal. The surface and its texture coordinates stay.
 *
 * @reference [Max, Weights for Computing Vertex Normals from Facet Normals](https://doi.org/10.1080/10867651.1999.10487501):
 *   the weight of a face at a corner
 */
export function creaseMesh(mesh: IAutoMovieMesh): IAutoMovieMesh {
  const { positions: p, uvs } = mesh;
  const count: number = p.length / 3;
  const indices: ArrayLike<number> = mesh.indices ?? Array.from({ length: count }, (_, i) => i);
  /** The cross product and its length for each face, and the weight of each corner. */
  const faces: Float64Array = new Float64Array(indices.length);
  const sizes: Float64Array = new Float64Array(indices.length / 3);
  const weights: Float64Array = new Float64Array(indices.length);
  for (let at: number = 0; at < indices.length; at += 3) {
    const [a, b, c] = [3 * indices[at]!, 3 * indices[at + 1]!, 3 * indices[at + 2]!];
    for (let k: number = 0; k < 3; ++k) {
      const u: number = (k + 1) % 3;
      const v: number = (k + 2) % 3;
      faces[at + k] = (p[b + u]! - p[a + u]!) * (p[c + v]! - p[a + v]!)
        - (p[b + v]! - p[a + v]!) * (p[c + u]! - p[a + u]!);
    }
    sizes[at / 3] = Math.sqrt(faces[at]! * faces[at]! + faces[at + 1]! * faces[at + 1]! + faces[at + 2]! * faces[at + 2]!);
    const edge = (from: number, to: number): number => {
      const [x, y, z] = [p[to]! - p[from]!, p[to + 1]! - p[from + 1]!, p[to + 2]! - p[from + 2]!];
      return x * x + y * y + z * z;
    };
    const [ab, bc, ca] = [edge(a, b), edge(b, c), edge(c, a)];
    weights.set([1 / (ab * ca), 1 / (ab * bc), 1 / (bc * ca)], at);
  }
  // Seams and rims repeat a point, so the corners are gathered by place.
  const places: Map<string, number[]> = new Map();
  const around: number[][] = Array.from({ length: count }, (_, i): number[] => {
    const key: string = `${p[3 * i]! + 0},${p[3 * i + 1]! + 0},${p[3 * i + 2]! + 0}`;
    const known: number[] | undefined = places.get(key);
    if (known) return known;
    const fresh: number[] = [];
    places.set(key, fresh);
    return fresh;
  });
  for (let i: number = 0; i < indices.length; ++i) around[indices[i]!]!.push(i);

  const positions: number[] = [];
  const normals: number[] = [];
  const texture: number[] = [];
  const out: number[] = [];
  const copies: number[][] = Array.from({ length: count }, () => []);
  for (let i: number = 0; i < indices.length; ++i) {
    const vertex: number = indices[i]!;
    const own: number = i - i % 3;
    const sum: [number, number, number] = [0, 0, 0];
    for (const corner of around[vertex]!) {
      const other: number = corner - corner % 3;
      const [u, v, w] = [faces[other]!, faces[other + 1]!, faces[other + 2]!];
      if (other !== own && faces[own]! * u + faces[own + 1]! * v + faces[own + 2]! * w
        < CREASE * sizes[own / 3]! * sizes[other / 3]!) continue;
      const weight: number = weights[corner]!;
      sum[0] += weight * u;
      sum[1] += weight * v;
      sum[2] += weight * w;
    }
    const length: number = Math.sqrt(sum[0] * sum[0] + sum[1] * sum[1] + sum[2] * sum[2]);
    const normal: number[] = sum.map((value) => value / length);
    let copy: number | undefined = copies[vertex]!.find((id) =>
      normal.every((value, k) => Math.abs(value - normals[3 * id + k]!) <= 1e-9));
    if (copy === undefined) {
      copy = positions.length / 3;
      copies[vertex]!.push(copy);
      positions.push(p[3 * vertex]!, p[3 * vertex + 1]!, p[3 * vertex + 2]!);
      normals.push(...normal);
      if (uvs) texture.push(uvs[2 * vertex]!, uvs[2 * vertex + 1]!);
    }
    out.push(copy);
  }
  return { positions, normals, uvs: uvs && texture, indices: out, skin: null };
}
