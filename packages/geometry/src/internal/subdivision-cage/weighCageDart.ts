import type { ICageDart } from "./ICageDart";

const DECAY: number = (3 - Math.sqrt(5)) / 2;

/**
 * Weigh the limit position of a vertex where one crease ends.
 *
 * The weights are the left eigenvector of one Catmull-Clark step on the
 * vertex, its neighbors and its face centers. The step splits the sharp edge
 * at its midpoint. Around the vertex, starting at the sharp edge, face weights
 * and shares of smooth edges alternate as `x[j]` with
 * `3 x[j] = 4 + x[j - 1] + x[j + 1]` and `x = 0` at both sides of the sharp
 * edge. Without a crease every `x` is 4, which gives the smooth limit.
 *
 * @reference [Halstead, Kass and DeRose, "Efficient, Fair Interpolation using Catmull-Clark Surfaces"](https://doi.org/10.1145/166117.166121)
 *   for limit positions from left eigenvectors.
 */
export function weighCageDart(
  vertex: number,
  sharp: number,
  neighbors: readonly number[],
  faces: readonly number[],
  quads: Int32Array,
): ICageDart {
  const faceWeights: number[] = faces.map(() => 4);
  const neighborWeights: number[] = neighbors.map(() => 2);
  /** The neighbor of the vertex on the other side of a face. */
  const across = (face: number, neighbor: number): number => {
    for (let k: number = 0; k < 4; ++k) {
      if (quads[4 * face + k] !== vertex) continue;
      const next: number = quads[4 * face + ((k + 1) & 3)]!;
      const previous: number = quads[4 * face + ((k + 3) & 3)]!;
      if (next === neighbor) return previous;
      if (previous === neighbor) return next;
    }
    return -1;
  };

  // Walk around the vertex from the sharp edge back to it.
  const fanFaces: number[] = [];
  const fanNeighbors: number[] = [];
  const visited: Set<number> = new Set();
  let neighbor: number = sharp;
  while (visited.size < faces.length) {
    const at: number = faces.findIndex(
      (face, k) => visited.has(k) === false && across(face, neighbor) >= 0,
    );
    if (at < 0) break;
    visited.add(at);
    fanFaces.push(at);
    neighbor = across(faces[at]!, neighbor);
    if (neighbor === sharp) break;
    fanNeighbors.push(neighbors.indexOf(neighbor));
  }

  const count: number = 2 * fanFaces.length;
  const powers: number[] = [1];
  for (let j: number = 1; j <= count; ++j) powers.push(powers[j - 1]! * DECAY);
  const share = (j: number): number =>
    4 - (4 * (powers[j]! + powers[count - j]!)) / (1 + powers[count]!);
  fanFaces.forEach((at, i) => {
    faceWeights[at] = share(2 * i + 1);
  });
  fanNeighbors.forEach((at, i) => {
    neighborWeights[at] = 1 + share(2 * i + 2) / 4;
  });
  neighborWeights[neighbors.indexOf(sharp)] =
    2 + (share(1) + share(count - 1)) / 4;

  const n: number = faces.length;
  let faceSum: number = 0;
  for (const weight of faceWeights) faceSum += weight;
  const center: number = n * n - faceSum / 4;
  let sum: number = center + faceSum;
  for (const weight of neighborWeights) sum += weight;
  return {
    center: center / sum,
    neighbors: neighborWeights.map((weight) => weight / sum),
    faces: faceWeights.map((weight) => weight / sum),
  };
}
