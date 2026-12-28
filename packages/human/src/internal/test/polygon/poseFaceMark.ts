import type { IAutoMovieMesh, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The corners of a mark of the drawn face in a pose, as a drawing adds the targets of a mesh.
 *
 * @param pose What the rig states: weights by channel, and degrees by `joint.axis`.
 */
export function poseFaceMark(
  mesh: IAutoMovieMesh,
  pose: Readonly<Record<string, number>> = {},
): IAutoMovieVector3[] {
  const at: number[] = Array.from(mesh.positions);
  for (const { positions, weight } of mesh.targets ?? []) {
    const share: number = weight!.factors.reduce((product, { coordinate, curve: { points } }) => {
      const value: number = pose["axis" in coordinate ? `${coordinate.of}.${coordinate.axis}` : coordinate.of] ?? 0;
      const next: number = points.findIndex(({ source }) => source >= value);
      if (next === 0) return product * points[0]!.output;
      if (next < 0) return product * points.at(-1)!.output;
      const [a, b] = [points[next - 1]!, points[next]!];
      return product * (a.output + ((b.output - a.output) * (value - a.source)) / (b.source - a.source));
    }, 1);
    for (let i: number = 0; i < at.length; ++i) at[i]! += share * positions[i]!;
  }
  return Array.from({ length: at.length / 3 }, (_, i) => ({ x: at[3 * i]!, y: at[3 * i + 1]!, z: at[3 * i + 2]! }));
}
