import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

/** Append the original station-grid pole fans to the supplied mesh buffers. */
export function humanLoftMeshFans(
  caps: IAutoMovieHumanLoftMesh.FansCaps,
  rows: number,
  phases: number,
  positions: number[],
  indices: number[],
): void {
  for (const terminal of caps) {
    if (terminal === undefined) continue;
    const row: number = terminal.end === "bottom" ? 0 : rows - 1;
    const apex: number = positions.length / 3;
    positions.push(...terminal.point);
    for (let k: number = 0; k < phases; ++k)
      indices.push(apex, row * phases + k, row * phases + ((k + 1) % phases));
  }
}
