import type { IAutoMovieVector3 } from "@automovie/interface";

/** Keep the first point at each XZ coordinate. */
export function dedupeXZ(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  const seen: Map<number, number | Set<number>> = new Map();
  const out: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < points.length; ++i) {
    const p: IAutoMovieVector3 = points[i]!;
    const px: number = p.x;
    const pz: number = p.z;
    const entry: number | Set<number> | undefined = seen.get(px);
    if (entry === undefined) {
      seen.set(px, pz);
      out.push(p);
    } else if (typeof entry === "number") {
      if (entry === pz) continue;
      seen.set(px, new Set([entry, pz]));
      out.push(p);
    } else if (!entry.has(pz)) {
      entry.add(pz);
      out.push(p);
    }
  }
  return out;
}
