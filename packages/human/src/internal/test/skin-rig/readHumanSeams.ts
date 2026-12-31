import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";

/**
 * Count how often each two parts of a mesh meet.
 *
 * Each seam passes through edges with one corner on each part. Two triangles
 * that share an edge entirely on one part may lie on separate seams.
 *
 * @returns The pairs that meet, in the order of `parts`, and the number of seams between two parts.
 */
export function readHumanSeams({ indices, owners, parts }: Pick<AutoMovieGeometryLoftAssembly.IMesh, "indices" | "owners" | "parts">): {
  readonly pairs: readonly (readonly [string, string])[];
  readonly between: (one: string, other: string) => number;
} {
  const strips = new Map<number, number[]>();
  const key = (a: number, b: number): number => Math.min(a, b) * parts.length + Math.max(a, b);
  for (let i = 0; i < indices.length; i += 3) {
    const a = owners[indices[i]!]!, b = owners[indices[i + 1]!]!, c = owners[indices[i + 2]!]!;
    if (a === b && b === c) continue;
    const add = (pair: number): void => {
      const faces = strips.get(pair);
      if (faces) faces.push(i);
      else strips.set(pair, [i]);
    };
    if (a !== b) add(key(a, b));
    if (c !== a && c !== b) {
      add(key(a, c));
      if (a !== b) add(key(b, c));
    }
  }
  const seams = new Map<number, number>();
  for (const [pair, faces] of strips)
    seams.set(pair, countStrips(indices, faces, owners, Math.floor(pair / parts.length), pair % parts.length));
  return {
    pairs: [...seams.keys()].sort((a, b) => a - b)
      .map((pair) => [parts[Math.floor(pair / parts.length)]!, parts[pair % parts.length]!]),
    between: (one, other) => seams.get(key(parts.indexOf(one), parts.indexOf(other))) ?? 0,
  };
}

function countStrips(indices: Uint32Array, faces: readonly number[], owners: Int32Array, low: number, high: number): number {
  const first = new Map<string, number>();
  const parents = faces.map((_, i) => i);
  const find = (i: number): number => {
    while (parents[i] !== i) i = parents[i] = parents[parents[i]!]!;
    return i;
  };
  let count = faces.length;
  faces.forEach((offset, face) => {
    for (let j = 0; j < 3; ++j) {
      const a = indices[offset + j]!, b = indices[offset + (j + 1) % 3]!;
      const x = owners[a]!, y = owners[b]!;
      if (Math.min(x, y) !== low || Math.max(x, y) !== high) continue;
      const edge = a < b ? `${a},${b}` : `${b},${a}`;
      const other = first.get(edge);
      if (other === undefined) {
        first.set(edge, face);
        continue;
      }
      const [one, two] = [find(face), find(other)];
      if (one === two) continue;
      parents[one] = two;
      --count;
    }
  });
  return count;
}
