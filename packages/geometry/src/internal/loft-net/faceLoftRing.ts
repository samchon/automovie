/**
 * Tell the direction along which the area of every face round a vertex counts, the mean normal of its corners with a length of a half.
 *
 * It holds while no corner turns, wherever the vertex goes, so many places are read with it.
 *
 * @param sides Two vertices for each face, in the turning of the face.
 */
export function faceLoftRing(
  { normals, vertex, sides }: { readonly normals: Float64Array; readonly vertex: number; readonly sides: ArrayLike<number> },
): Float64Array {
  const facing = new Float64Array(3 * sides.length / 2);
  const a: number = 3 * vertex;
  for (let i: number = 0; i < sides.length; i += 2) {
    const [b, c]: [number, number] = [3 * sides[i]!, 3 * sides[i + 1]!];
    const x: number = normals[a]! + normals[b]! + normals[c]!;
    const y: number = normals[a + 1]! + normals[b + 1]! + normals[c + 1]!;
    const z: number = normals[a + 2]! + normals[b + 2]! + normals[c + 2]!;
    const size: number = 2 * Math.sqrt(x * x + y * y + z * z) || 1;
    const k: number = 3 * i / 2;
    facing[k] = x / size;
    facing[k + 1] = y / size;
    facing[k + 2] = z / size;
  }
  return facing;
}
