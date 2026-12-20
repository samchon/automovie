import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

/** ContactWindow defaults affect admission without assigning a numerical weight share. */
export function bearsLoad({ kind, load, support }: Reader.IContact): boolean {
  if (kind === "strike") return false;
  if (kind === "grip") return (load ?? 0) > 0 &&
    (support.kind !== "prop" || support.carries === false);
  return load === undefined || load > 0;
}
