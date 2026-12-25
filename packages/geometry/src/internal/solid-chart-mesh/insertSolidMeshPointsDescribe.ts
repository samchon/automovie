import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IAutoMovieSolidMeshPlan } from "../../geometry/solid/IAutoMovieSolidMeshPlan";
import type { IInsertSolidMeshPointsHit } from "./IInsertSolidMeshPointsHit";

/*
 * A refusal with the inserted point's identity and chart and each located
 * triangle with its signs; nonfinite numbers are spelled out.
 */
export function insertSolidMeshPointsDescribe(
  detail: string,
  vertices: ReadonlyMap<number, Readonly<AutoMovieVector2Tuple>>,
  triangles: readonly IAutoMovieSolidMeshPlan.ITriangle[],
  hits: readonly IInsertSolidMeshPointsHit[],
  id: number,
  point: Readonly<AutoMovieVector2Tuple>,
  period: number | undefined,
  indexed: boolean,
): string {
  return (
    detail +
    "; diagnostic=" +
    JSON.stringify(
      {
        inserted: { id, chart: [...point] },
        period: period ?? null,
        indexed,
        hits: hits.map(
          (
            hit: IInsertSolidMeshPointsHit,
          ): {
            index: number;
            vertices: number[];
            lifts: number[];
            charts: number[][];
            lift: number;
            signs: number[];
            cover: number[][];
          } => {
            const triangle: IAutoMovieSolidMeshPlan.ITriangle =
              triangles[hit.index]!;
            return {
              index: hit.index,
              vertices: [...triangle.vertices],
              lifts: [...triangle.lifts],
              charts: triangle.vertices.map((corner: number): number[] => [
                ...vertices.get(corner)!,
              ]),
              lift: hit.lift,
              signs: [...hit.signs],
              cover: hit.chart.map(
                (corner: Readonly<AutoMovieVector2Tuple>): number[] => [
                  ...corner,
                ],
              ),
            };
          },
        ),
      },
      (_key: string, value: unknown): unknown =>
        // JSON.stringify turns overflowed Infinity diagnostic numbers into null; spell them out.
        typeof value === "number" && Math.abs(value) === Infinity
          ? String(value)
          : value,
    )
  );
}
