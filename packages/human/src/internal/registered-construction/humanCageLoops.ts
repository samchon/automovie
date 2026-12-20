import type { IAutoMovieHumanEyelid } from "@automovie/interface";

// Each control edge has two children. The canthal arcs can have
// different sample counts and the medial endpoint can straddle phase zero.
export function humanCageLoops(
  lids: readonly IAutoMovieHumanEyelid.IColumns[],
  loops: Readonly<Record<string, Int32Array>>,
): Readonly<Record<string, Int32Array>> {
  const result: Record<string, Int32Array> = { ...loops };
  for (const { name, medial, lateral, columns } of lids)
    for (const line of ["anterior", "posterior"]) {
      const side: string = name.slice("eye.".length);
      const ring: Int32Array = loops[`${name}.${line}`]!;
      const count: number = ring.length;
      const steps: number = (2 * (lateral - medial) + count) % count;
      const a: Int32Array = Int32Array.from({ length: steps + 1 }, (_, i) => ring[(2 * medial + i) % count]!);
      const b: Int32Array = Int32Array.from({ length: count - steps + 1 },
        (_, i) => ring[(2 * medial + count - i) % count]!);
      const above: boolean = columns[(medial + 1) % columns.length]!.upper;
      result[`eyelid.upper.${line}.${side}`] = above ? a : b;
      result[`eyelid.lower.${line}.${side}`] = above ? b : a;
    }
  return result;
}
