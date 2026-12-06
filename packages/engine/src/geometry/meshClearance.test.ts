import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieMark,
  IAutoMovieMesh,
  IAutoMovieMeshClearanceWitness,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";
import {
  assert,
  describe,
  test,
} from "../../../../tooling/test-runner/src/support/unit.ts";

describe("mesh clearance", () => {
  test("reports the marked feature and cap rules for mixed vertex and triangle witnesses", (): void => {
    function triangle(z: number): IAutoMovieMesh {
      return {
        positions: [0, 0, z, 1, 0, z, 0, 1, z],
        normals: null,
        uvs: null,
        indices: [0, 1, 2],
        skin: null,
      };
    }
    function marks(front: IAutoMovieMesh): IAutoMovieMark[] {
      const witnesses: IAutoMovieMeshClearanceWitness[] = [];
      AutoMovieEngineGeometry.measureMeshClearance(
        front,
        triangle(0),
        "z",
        (w: IAutoMovieMeshClearanceWitness): void => {
          witnesses.push(w);
        },
      );
      return AutoMovieEngineGeometry.markMeshClearance({
        path: "lid",
        front,
        axis: "z",
        witnesses,
        anchor: "box",
      });
    }
    function segment(mark: IAutoMovieMark): number[] {
      return mark.shape.type === "segments" ? mark.shape.points : [];
    }

    const clear: IAutoMovieMark[] = marks(triangle(0.1));
    assert(
      clear.length > 0 &&
        clear.every((mark: IAutoMovieMark): boolean => {
          const p: number[] = segment(mark);
          return (
            !mark.flagged &&
            nclose(p[2]!, 0.1) &&
            nclose(p[5]!, 0) &&
            nclose(p[0]!, p[3]!) &&
            nclose(p[1]!, p[4]!)
          );
        }),
      "clear",
    );

    const crossed: IAutoMovieMark[] = marks(triangle(-0.1));
    assert(
      crossed.length > 0 &&
        crossed.every(
          (mark: IAutoMovieMark): boolean =>
            mark.flagged &&
            nclose(segment(mark)[2]!, -0.1) &&
            nclose(segment(mark)[5]!, 0),
        ),
      "crossed",
    );

    assert.deepStrictEqual(
      [clear[0]!.kind, clear[0]!.path, clear[0]!.anchor],
      ["clearance", "lid/clearance/0", "box"],
      "identity",
    );

    const witness: IAutoMovieMeshClearanceWitness = {
      triangle: 0,
      backTriangle: 0,
      vertices: [0, 1, 2],
      weights: [-1, 1, 1],
      gap: -1,
    };
    function mark(
      proposal: IAutoMovieMeshClearanceWitness,
      front: IAutoMovieMesh = triangle(0),
      axis: "x" | "y" | "z" = "z",
    ): IAutoMovieMark {
      return AutoMovieEngineGeometry.markMeshClearance({
        path: "lid",
        front,
        axis,
        witnesses: [proposal],
        anchor: null,
      })[0]!;
    }
    const extrapolated = mark(witness);
    assert.deepStrictEqual(
      [segment(extrapolated), extrapolated.flagged, extrapolated.anchor],
      [[1, 1, 0, 1, 1, 1], true, null],
      "finite affine extrapolation",
    );
    const refusals: [string, () => unknown, string][] = [
      [
        "negative vertex",
        () => mark({ ...witness, vertices: [-1, 1, 2] }),
        "names vertex -1",
      ],
      [
        "unrepresentable endpoint",
        () =>
          mark(
            {
              ...witness,
              weights: [1, 0, 0],
              gap: -Number.MAX_VALUE,
            },
            triangle(Number.MAX_VALUE),
          ),
        "overflowed endpoints",
      ],
    ];
    assert.deepStrictEqual(
      refusals
        .filter(([, attempt, message]) => !throwsError(attempt, message))
        .map(([name]) => name),
      [],
      "malformed witnesses and marks",
    );

    assert.throws(
      (): void => {
      AutoMovieEngineGeometry.markMeshClearance({
        path: "lid",
        front: triangle(0.1),
        axis: "z",
        witnesses: [
          {
            triangle: 0,
            backTriangle: 0,
            vertices: [0, 1, 7],
            weights: [1, 0, 0],
            gap: 0,
          },
        ],
        anchor: null,
      });
    },
      "vertex outside the front",
    );
  });

  test("finds directional gaps in every axis and ignores empty or parallel inputs", (): void => {
    type Gap = { triangle: number; minimum: number };

    function mesh(
      points: number[][],
      indices: number[] | null = null,
    ): IAutoMovieMesh {
      return {
        positions: points.flat(),
        indices,
        normals: null,
        uvs: null,
        skin: null,
      };
    }
    function reads(label: string, gaps: Gap[], expected: number[]): void {
      return assert(
        gaps.length === expected.length &&
          gaps.every(
            (g: Gap, i: number): boolean =>
              Math.abs(g.minimum - expected[i]!) < 1e-12,
          ),
        `${label}: ${JSON.stringify(gaps)}`,
      );
    }
    const front: IAutoMovieMesh = mesh([
      [-2, -1, 0],
      [2, -1, 0],
      [0, 2, 0],
    ]);
    const back: IAutoMovieMesh = mesh([
      [-2, 1, 1],
      [0, -2, 1],
      [2, 1, 1],
    ]);
    const before: string = JSON.stringify([front, back]);

    const sloped: IAutoMovieMesh = {
      ...back,
      positions: back.positions.map((v: number, i: number): number =>
        i % 3 === 2 ? back.positions[i - 2]! : v,
      ),
    };
    reads(
      "crossed edge",
      AutoMovieEngineGeometry.measureMeshClearance(front, sloped, "z"),
      [-4 / 3],
    );

    for (const axis of ["x", "y", "z"] satisfies ("x" | "y" | "z")[]) {
      function permute(m: IAutoMovieMesh, lift: number): number[][] {
        return [0, 1, 2].map((i: number): number[] => {
          const u: number = m.positions[3 * i]!;
          const v: number = m.positions[3 * i + 1]!;
          const d: number = m.positions[3 * i + 2]!;
          return axis === "x"
            ? [d + lift, u, v]
            : axis === "y"
              ? [v, d + lift, u]
              : [u, v, d + lift];
        });
      }
      for (const lift of [0, 1, 2])
        for (const indices of [null, [2, 1, 0]])
          reads(
            `${axis} lift ${lift}`,
            AutoMovieEngineGeometry.measureMeshClearance(
              mesh(permute(front, lift), indices),
              mesh(permute(back, 0), indices),
              axis,
            ),
            [lift - 1],
          );
    }
    assert.deepStrictEqual(JSON.stringify([front, back]), before, "inputs kept");

    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureMeshClearance(front, mesh([]), "z"),
      [],
      "empty back",
    );
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureMeshClearance(mesh([]), back, "z"),
      [],
      "empty front",
    );
    for (const [dx, dy] of [
      [10, 0],
      [0, 10],
      [0, -10],
      [-10, 0],
    ])
      assert.deepStrictEqual(
        AutoMovieEngineGeometry.measureMeshClearance(
          front,
          {
            ...back,
            positions: back.positions.map(
              (v: number, i: number): number => v + [dx!, dy!, 0][i % 3]!,
            ),
          },
          "z",
        ),
        [],
        `aside ${dx},${dy}`,
      );
    const parallel: IAutoMovieMesh = mesh([
      [0, 0, 0],
      [1, 0, 0],
      [0, 0, 1],
    ]);
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureMeshClearance(parallel, back, "z"),
      [],
      "parallel front",
    );
    assert.deepStrictEqual(
      AutoMovieEngineGeometry.measureMeshClearance(front, parallel, "z"),
      [],
      "parallel back",
    );
  });

  test("finds the same independent gaps with separated and coincident projection bounds", (): void => {
    type Gap = { triangle: number; minimum: number };

    function mesh(
      points: number[][],
      indices: number[] | null = null,
    ): IAutoMovieMesh {
      return {
        positions: points.flat(),
        indices,
        normals: null,
        uvs: null,
        skin: null,
      };
    }
    function reads(label: string, gaps: Gap[], expected: number[]): void {
      return assert(
        gaps.length === expected.length &&
          gaps.every(
            (g: Gap, i: number): boolean =>
              Math.abs(g.minimum - expected[i]!) < 1e-12,
          ),
        `${label}: ${JSON.stringify(gaps)}`,
      );
    }

    function patch(x: number, y: number, z: number): number[][] {
      return [
        [x, y, z],
        [x + 1, y, z],
        [x, y + 1, z],
      ];
    }
    for (const spread of [0, 1]) {
      function at(i: number, z: number): number[][] {
        return patch(spread === 0 ? 4 * i : 0, spread === 1 ? 4 * i : 0, z);
      }
      const patches: number[][][] = Array.from(
        { length: 13 },
        (_: unknown, k: number) => at(k - 6, k - 6 + 10),
      );
      const population: IAutoMovieMesh = mesh(patches.flat());
      for (let i: number = -6; i <= 6; i++)
        reads(
          `${spread} patch ${i}`,
          AutoMovieEngineGeometry.measureMeshClearance(
            mesh(at(i, 30)),
            population,
            "z",
          ),
          [20 - i],
        );
      assert.deepStrictEqual(
        AutoMovieEngineGeometry.measureMeshClearance(
          mesh(patch(2, 2, 30)),
          population,
          "z",
        ),
        [],
        "gap",
      );
      reads(
        "vertex contact",
        AutoMovieEngineGeometry.measureMeshClearance(
          mesh(patch(1, 0, 30)),
          population,
          "z",
        ),
        [20],
      );
      const enclosing: IAutoMovieMesh = mesh([
        [-100, -100, 30],
        [100, -100, 30],
        [0, 100, 30],
      ]);
      for (const resident of [population, mesh([...patches].reverse().flat())])
        reads(
          "enclosing",
          AutoMovieEngineGeometry.measureMeshClearance(enclosing, resident, "z"),
          [14],
        );
    }
  });

  test("keeps zero clearance and refuses malformed or unrepresentable mesh bounds", (): void => {
    type Gap = { triangle: number; minimum: number };

    function mesh(
      points: number[][],
      indices: number[] | null = null,
    ): IAutoMovieMesh {
      return {
        positions: points.flat(),
        indices,
        normals: null,
        uvs: null,
        skin: null,
      };
    }
    function reads(label: string, gaps: Gap[], expected: number[]): void {
      return assert(
        gaps.length === expected.length &&
          gaps.every(
            (g: Gap, i: number): boolean =>
              Math.abs(g.minimum - expected[i]!) < 1e-12,
          ),
        `${label}: ${JSON.stringify(gaps)}`,
      );
    }

    const unit: IAutoMovieMesh = mesh(
      [
        [0, 0, 0],
        [1, 0, 0],
        [0, 1, 0],
      ],
      [0, 1, 2],
    );
    reads(
      "contact",
      AutoMovieEngineGeometry.measureMeshClearance(unit, unit, "z"),
      [0],
    );
    for (const bad of [
      { ...unit, positions: [0, 0] },
      { ...unit, indices: [0, 1] },
      { ...unit, indices: [0, 1, 3] },
      { ...unit, indices: [0, 1, -1] },
    ])
      assert(
        throwsError(
          (): unknown =>
            AutoMovieEngineGeometry.measureMeshClearance(bad, unit, "z"),
          "triangle buffers",
        ),
        "buffers",
      );
    function scaled(f: (v: number, i: number) => number): IAutoMovieMesh {
      return {
        ...unit,
        positions: unit.positions.map(f),
      };
    }
    assert(
      throwsError(
        (): unknown =>
          AutoMovieEngineGeometry.measureMeshClearance(
            { ...unit, positions: [0, 0, 0, 1e308, 0, 0, 0, 1e308, 0] },
            unit,
            "z",
          ),
        "projected area",
      ),
      "area overflow",
    );
    assert(
      throwsError(
        (): unknown =>
          AutoMovieEngineGeometry.measureMeshClearance(
            scaled((v: number, i: number) => (i % 3 === 2 ? 1e308 : v)),
            scaled((v: number, i: number) => (i % 3 === 2 ? -1e308 : v)),
            "z",
          ),
        "arithmetic",
      ),
      "depth overflow",
    );
    assert(
      throwsError(
        (): unknown =>
          AutoMovieEngineGeometry.measureMeshClearance(
            { ...unit, positions: [-1e308, 0, 0, 0, 0, 0, -1e308, 1e-308, 0] },
            { ...unit, positions: [0, 0, 0, 1e308, 0, 0, 1e308, 1e-308, 0] },
            "z",
          ),
        "clipping",
      ),
      "clipping overflow",
    );
  });
});
