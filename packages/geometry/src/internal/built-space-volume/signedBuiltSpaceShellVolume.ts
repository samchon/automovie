import type {
  IAutoMovieSpaceShell,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Measure a closed shell's signed volume in cubic metres.
 *
 * Outward winding contributes positive volume and inward voids subtract.
 * Missing vertices and incomplete index groups are skipped. Large coordinates
 * can reduce precision.
 */
export function signedBuiltSpaceShellVolume(
  shell: IAutoMovieSpaceShell,
): number {
  let sum: number = 0;
  for (let face: number = 0; face + 2 < shell.triangles.length; face += 3) {
    const a: IAutoMovieVector3 | undefined =
      shell.vertices[shell.triangles[face]!];
    const b: IAutoMovieVector3 | undefined =
      shell.vertices[shell.triangles[face + 1]!];
    const c: IAutoMovieVector3 | undefined =
      shell.vertices[shell.triangles[face + 2]!];
    if (a === undefined || b === undefined || c === undefined) continue;
    sum +=
      a.x * (b.y * c.z - b.z * c.y) +
      a.y * (b.z * c.x - b.x * c.z) +
      a.z * (b.x * c.y - b.y * c.x);
  }
  return sum / 6;
}
