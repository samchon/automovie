import type {
  AutoMovieVector2Tuple,
  IAutoMovieSolidMeshIncidence,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";
import {
  AutoMovieEngineConstruction,
  AutoMovieEngineSolidMeshConstraints,
} from "../index";

const period: number = 8;

function signedDoubledTriangleArea(
  a: AutoMovieVector2Tuple,
  b: AutoMovieVector2Tuple,
  c: AutoMovieVector2Tuple,
): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

export const checks = [
  [
    "triangulates all covered boundary edges at extreme station scales",
    (): void => {
      const boundary: IAutoMovieSolidMeshIncidence.IWalk = {
        vertices: [0, 1, 2, 3, 4],
        lifts: [0, 0, 0, 1, 1],
        winding: 0,
      };
      for (const [rise, scale] of [
        [0, 1],
        [2 ** -44, 1],
        [2 ** -44, 2 ** -1008],
        [2 ** -44, 2 ** 520],
      ] as const) {
        const chart: Map<number, AutoMovieVector2Tuple> = new Map([
          [0, [0, 7]],
          [1, [scale, 7]],
          [2, [2 * scale, 7 + rise]],
          [3, [2 * scale, 0]],
          [4, [0, 0]],
        ]);
        const result = AutoMovieEngineConstruction.triangulateSolidBoundary(
          chart,
          boundary,
          period,
          true,
        );
        assert(result.success, result.success ? undefined : result.reason);
        assert.equal(result.value.length, 3);
    
        let twiceArea: number = 0;
        const boundaryUses: Map<string, number> = new Map();
        for (const triangle of result.value) {
          const points: AutoMovieVector2Tuple[] = triangle.vertices.map(
            (vertex: number, index: number): AutoMovieVector2Tuple => {
              const [station, phase]: AutoMovieVector2Tuple = chart.get(vertex)!;
              return [station, phase + triangle.lifts[index]! * period];
            },
          );
          const signed: number = signedDoubledTriangleArea(
            points[0]!,
            points[1]!,
            points[2]!,
          );
          assert(signed > 0, `triangle at rise ${rise} and station scale ${scale}`);
          twiceArea += signed;
          for (const from of [0, 1, 2] as const) {
            const to: number = (from + 1) % 3;
            const lift: number = triangle.lifts[to]! - triangle.lifts[from]!;
            const edge: string = `${triangle.vertices[from]}/${triangle.vertices[to]}/${lift}`;
            boundaryUses.set(edge, (boundaryUses.get(edge) ?? 0) + 1);
          }
        }
        // The rectangle loses one triangle of base `scale` and height `rise`.
        assert(Math.abs(twiceArea / scale - (4 - rise)) < 8 * Number.EPSILON);
        for (const edge of ["0/1/0", "1/2/0", "2/3/1", "3/4/0", "4/0/-1"])
          assert.equal(boundaryUses.get(edge), 1, `covered boundary edge ${edge}`);
      }
    },
  ],
  [
    "refuses two cover edges that would share a global pair",
    (): void => {
      const chart: Map<number, AutoMovieVector2Tuple> = new Map([
        [0, [0, 0]],
        [1, [1, 0]],
        [2, [1, 1]],
      ]);
    
      const result = AutoMovieEngineConstruction.triangulateSolidBoundary(
        chart,
        { vertices: [0, 1, 2, 0, 1, 2], lifts: [0, 0, 0, 1, 0, 1], winding: 0 },
        period,
        true,
      );
      assert(!result.success);
      assert.equal(
        result.reason,
        "kept boundary projects distinct cover edges onto the same global pair",
      );
    },
  ],
  [
    "splits a lifted crossing only when its shared vertex is supplied",
    (): void => {
      const chart: Map<number, AutoMovieVector2Tuple> = new Map([
        [0, [0, 7]],
        [1, [2, 1]],
        [2, [0, 0]],
        [3, [2, 0]],
      ]);
      const constraints: Parameters<typeof AutoMovieEngineSolidMeshConstraints.split>[1] = [
        { a: 0, b: 1, turn: 1 },
        { a: 2, b: 3, turn: 0 },
      ];
    
      const missing = AutoMovieEngineSolidMeshConstraints.split(
        chart,
        constraints,
        period,
      );
      assert(!missing.success);
      assert.equal(
        missing.reason,
        "subconstraints 0 and 1 cross without a supplied shared vertex",
      );
    
      const supplied: Map<number, AutoMovieVector2Tuple> = new Map(chart);
      supplied.set(4, [1, 0]);
      const split = AutoMovieEngineSolidMeshConstraints.split(
        supplied,
        constraints,
        period,
      );
      assert(split.success, split.success ? undefined : split.reason);
      assert.deepEqual(split.value, [
        { a: 0, b: 4, turn: 1, sources: [0] },
        { a: 1, b: 4, turn: 0, sources: [0] },
        { a: 2, b: 4, turn: 0, sources: [1] },
        { a: 3, b: 4, turn: 0, sources: [1] },
      ]);
    },
  ],
] as const;
