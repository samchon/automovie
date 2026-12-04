import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

export function vertices(
  context: IAutoMovieHumanLoftMesh.IContext,
  points: IAutoMovieHumanLoftMesh.VerticesPoints,
): number[] {
  const first: number = context.positions.length / 3;
  for (const p of points) context.positions.push(p[0], p[1], p[2]);
  return points.map((_: unknown, i: number): number => first + i);
}
