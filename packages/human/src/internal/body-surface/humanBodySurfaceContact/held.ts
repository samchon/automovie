import "../../../generation/AutoMovieHumanBodySurfacePhases";
import "../../../generation/AutoMovieHumanBodySurfaceRead";

export function held(
  pinned: ReadonlySet<number>,
  faces: readonly number[],
  normals: number[],
): number[] {
  const out: number[] = [...normals];
  for (const v of pinned) {
    const l: number = Math.hypot(
      faces[3 * v]!,
      faces[3 * v + 1]!,
      faces[3 * v + 2]!,
    );
    if (l > 1e-12)
      for (let k: number = 0; k < 3; k++)
        out[3 * v + k] = faces[3 * v + k]! / l;
  }
  return out;
}
