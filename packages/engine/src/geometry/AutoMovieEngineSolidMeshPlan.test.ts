import { AutoMovieEngineSolidMeshPlan } from "@automovie/engine";
import type {
  IAutoMovieResult,
  IAutoMovieSolidMeshConstraints,
  IAutoMovieSolidMeshPlan,
} from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit.ts";

test("AutoMovieEngineSolidMeshPlan bridges neighboring solid chart cycles without leaving unmatched edges", (): void => {
  const period: number = 2 * Math.PI;
  const n: number = 8;
  for (const offset of [4, 3, 0])
    for (const scale of [1, 40]) {
      const label: string = `offset ${offset} scale ${scale}`;
      const points: Map<number, readonly [number, number]> = new Map();
      for (let k: number = 0; k < n; ++k)
        points.set(k, [0, (period * ((k + offset) % n)) / n]);
      for (let k: number = 0; k < n; ++k)
        points.set(n + k, [1, (period * k) / n]);
      const constraints: IAutoMovieSolidMeshConstraints.ISegment[] = [];
      for (const base of [0, n])
        for (let k: number = 0; k < n; ++k) {
          const a: number = base + k;
          const b: number = base + ((k + 1) % n);
          constraints.push({
            a,
            b,
            turn: Math.round((points.get(a)![1] - points.get(b)![1]) / period),
          });
        }
      const result: IAutoMovieResult<IAutoMovieSolidMeshPlan.IPlan> =
        AutoMovieEngineSolidMeshPlan.triangulate(
          points,
          constraints,
          (u: number): boolean => u > 0 && u < 1,
          period,
          true,
          undefined,
          scale,
        );
      if (!result.success) throw new Error(`${label}: ${result.reason}`);
      const plan: IAutoMovieSolidMeshPlan.IPlan = result.value;
      assert.deepStrictEqual(
        plan.triangles.length,
        2 * n,
        `${label} triangles`,
      );
      let total: number = 0;
      for (const triangle of plan.triangles) {
        const chart: [number, number][] = triangle.vertices.map(
          (id: number, k: number): [number, number] => [
            points.get(id)![0],
            points.get(id)![1] + triangle.lifts[k]! * period,
          ],
        );
        const [a, b, c]: [number, number][] = chart;
        const area: number =
          ((b![0] - a![0]) * (c![1] - a![1]) -
            (b![1] - a![1]) * (c![0] - a![0])) /
          2;
        const span: number =
          Math.max(a![1], b![1], c![1]) - Math.min(a![1], b![1], c![1]);
        assert(area > 0, `${label} area ${triangle.vertices.join("/")}`);
        assert(
          span < period / 2,
          `${label} span ${triangle.vertices.join("/")}`,
        );
        total += area;
      }
      assert(nclose(total, period, 1e-12 * period), `${label} total`);
      if (offset === 0 && scale === 1) {
        const occupied: Set<string> = new Set();
        for (let a: number = 0; a < n; ++a)
          for (let b: number = n; b < 2 * n; ++b) occupied.add(`${a}/${b}`);
        const blocked: IAutoMovieSolidMeshPlan.IResult =
          AutoMovieEngineSolidMeshPlan.triangulate(
            points,
            constraints,
            (u: number): boolean => u > 0 && u < 1,
            period,
            true,
            occupied,
          );
        assert(
          !blocked.success &&
            blocked.reason ===
              "visibility left a kept boundary without an admitted component bridge",
          "occupying every inter-cycle edge exhausts the bridge search",
        );
      }
    }

  const invalid: IAutoMovieResult<IAutoMovieSolidMeshPlan.IPlan> =
    AutoMovieEngineSolidMeshPlan.triangulate(
      new Map<number, readonly [number, number]>([[0, [0, 0]]]),
      [{ a: 0, b: 1, turn: 0 }],
      (): boolean => true,
    );
  assert(
    !invalid.success &&
      invalid.reason ===
        "constraint 0 has an unavailable endpoint or invalid turn",
    "missing original endpoint retains the specific planning refusal",
  );
});
