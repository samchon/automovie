import type { IAutoMovieConstructionRealization } from "@automovie/interface";

// Semantic eye rings start at the medial canthus with an equal number
// of edges per lid. Publish both paths medial-to-lateral, retaining the
// shared endpoints and the complete rings for cyclic readers.
export function humanCageLoops(
  mesh: IAutoMovieConstructionRealization.IMesh,
  loops: Readonly<Record<string, Int32Array>>,
): Readonly<Record<string, Int32Array>> {
  const result: Record<string, Int32Array> = { ...loops };
  for (const side of ["left", "right"])
    for (const line of ["anterior", "posterior"]) {
      const ring: Int32Array = loops[`eye.${side}.${line}`]!;
      const count: number = ring.length;
      const a: Int32Array = ring.slice(0, count / 2 + 1);
      const b: Int32Array = Int32Array.from(a, (_, i) => ring[(count - i) % count]!);
      const height = (arc: Int32Array): number => mesh.positions[3 * arc[count / 4]! + 1]!;
      const above: boolean = height(a) > height(b);
      result[`eyelid.upper.${line}.${side}`] = above ? a : b;
      result[`eyelid.lower.${line}.${side}`] = above ? b : a;
    }
  return result;
}
