import type { IAutoMovieProfilePoint } from "@automovie/interface";

/**
 * Test projections onto the three normalized edge normals in local metres.
 */
export function separatedBuildingTriangles(
  first: readonly IAutoMovieProfilePoint[],
  second: readonly IAutoMovieProfilePoint[],
): boolean {
  return first.some((a: IAutoMovieProfilePoint, edge: number): boolean => {
    const b: IAutoMovieProfilePoint = first[(edge + 1) % 3]!;
    const length: number = Math.hypot(b.x - a.x, b.y - a.y);
    const x: number = (a.y - b.y) / length;
    const y: number = (b.x - a.x) / length;
    /**
     * Project relative to the edge origin to preserve local precision.
     */
    function project(p: IAutoMovieProfilePoint): number {
      return (p.x - a.x) * x + (p.y - a.y) * y;
    }
    const u: number[] = first.map(project);
    const v: number[] = second.map(project);
    return (
      Math.min(Math.max(...u), Math.max(...v)) <=
      Math.max(Math.min(...u), Math.min(...v)) + 1e-9
    );
  });
}
