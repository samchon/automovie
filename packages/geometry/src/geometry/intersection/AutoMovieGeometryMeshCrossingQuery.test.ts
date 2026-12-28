import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { throwsError } from "@automovie/config";
import { AutoMovieGeometryMeshCrossingQuery } from "./AutoMovieGeometryMeshCrossingQuery";
import type { IAutoMovieMesh, IAutoMovieMeshCrossing } from "@automovie/interface";

describe("AutoMovieGeometryMeshCrossingQuery", () => {
  test("Prepare physical triangle indices without copying every vertex identity", () => {
    const copies: number[] = [];
    const stable: boolean[] = [];
    for (const n of [8, 16]) {
      const positions = [0, 0, 0, 2, 0, 0, 0, 2, 0, 0.5, 0.5, -1, 0.5, 0.5, 1, 1.5, 0.5, 1];
      const indices = [0, 1, 2, 3, 4, 5];
      for (let i = 6; i < n; ++i) {
        positions.push(i, i, i);
        indices.push(i, i, i);
      }
      for (let i = 0; i < 8 * n; ++i) positions.push(80 + i, 0, 0);
      for (const ordered of [indices, [...indices].reverse()]) {
        const mesh = { positions, indices: [...ordered], normals: null, skin: null, uvs: null };
        const prepare = AutoMovieGeometryMeshCrossingQuery.prepareSelf;
        const expected = prepare(mesh)(positions);
        assert.equal(expected.crossings.length, 1);
        const from = Int32Array.from;
        const tables = new Set<unknown>();
        try {
          Int32Array.from = new Proxy(from, {
            apply(target, receiver, args) {
              tables.add(args[0]);
              return Reflect.apply(target, receiver, args);
            },
          });
          const measure = prepare(mesh, (vertices) => {
            copies.push(tables.has(vertices) ? vertices.length : 0);
            if (Array.isArray(vertices)) vertices.fill(0);
            assert.deepEqual(prepare(mesh)(positions), expected);
            for (const [i, vertex] of mesh.indices.entries())
              if (vertex >= 3 && vertex <= 5) mesh.indices[i] = n;
          });
          const observed = measure(positions);
          stable.push(observed.crossings.length === 1 &&
            observed.crossings[0]!.triangle === expected.crossings[0]!.triangle &&
            observed.crossings[0]!.other === expected.crossings[0]!.other);
          assert.deepEqual(measure(positions), observed);
          assert.throws(() => measure([]), /vertex count/);
        } finally {
          Int32Array.from = from;
        }
      }
    }
    assert.deepEqual({ copies, stable }, { copies: [0, 0, 0, 0], stable: [true, true, true, true] });
  });

  test("uses prepared subject ordinals and invalidates only a refitted snapshot", (): void => {
    const floor: IAutoMovieMesh = {
      positions: [8, 0, 0, 9, 0, 0, 8, 1, 0, 0, 0, 0, 2, 0, 0, 0, 2, 0],
      indices: null, normals: null, uvs: null, skin: null,
    };
    const wall: IAutoMovieMesh = {
      ...floor,
      positions: [0.5, 0.25, -1, 0.5, 0.75, -1, 0.5, 0.5, 1],
    };
    const target: AutoMovieGeometryMeshCrossingQuery = AutoMovieGeometryMeshCrossingQuery.prepare(floor);
    const subject: AutoMovieGeometryMeshCrossingQuery = AutoMovieGeometryMeshCrossingQuery.prepare(wall);
    const witnessed: number[][] = [];
    assert.equal(target.crosses(subject, {
      acceptTransversePoint: (_: readonly number[], a: number, b: number): boolean => {
        witnessed.push([a, b]);
        return false;
      },
    }), false);
    assert.ok(witnessed.length > 0);
    for (const pair of witnessed) assert.deepEqual(pair, [0, 1]);
    wall.positions = wall.positions.map((x: number): number => x + 10);
    assert.ok(target.crosses(subject));
    assert.ok(!target.crosses(subject.withPositions(wall.positions)));
    assert.ok(!target.crosses(wall));
    assert.throws(() => target.crosses({ ...wall, indices: [3, 4, 5] }));
    assert.ok(target.crosses(subject));
  });

  test("distinguishes true crossings, coplanar overlap and shared edges or points", (): void => {
    function mesh(positions: number[], indices: number[] | null): IAutoMovieMesh {
      return {
        positions,
        indices,
        normals: null,
        uvs: null,
        skin: null,
      };
    }
    function blade(corners: number[][]): IAutoMovieMesh {
      return mesh(corners.flat(), [0, 1, 2]);
    }
    const flat: IAutoMovieMesh = blade([
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    ]);
    const one: IAutoMovieMeshCrossing[] = [
      { triangle: 0, other: 0, coplanar: false },
    ];
    function crossing(
      label: string,
      corners: number[][],
      expected: IAutoMovieMeshCrossing[],
    ): void {
      return assert.deepStrictEqual(
        AutoMovieGeometryMeshCrossingQuery.measure(flat, blade(corners)),
        expected,
        label,
      );
    }
    const through: IAutoMovieMesh = blade([
      [0.25, 0.25, -1],
      [0.25, 0.25, 1],
      [0.75, 0.25, 1],
    ]);

    assert.deepStrictEqual(
      AutoMovieGeometryMeshCrossingQuery.measure(flat, through),
      one,
      "through",
    );
    assert.deepStrictEqual(
      AutoMovieGeometryMeshCrossingQuery.measure(through, flat),
      one,
      "swapped",
    );
    crossing(
      "lifted",
      [
        [0.25, 0.25, 1],
        [0.25, 0.25, 2],
        [0.75, 0.25, 2],
      ],
      [],
    );
    crossing(
      "beside",
      [
        [5, 5, -1],
        [5, 5, 1],
        [6, 5, 1],
      ],
      [],
    );

    crossing(
      "1 mm under",
      [
        [0.25, 0.25, -0.001],
        [0.25, 0.25, 1],
        [0.75, 0.25, 1],
      ],
      one,
    );
    crossing(
      "1 mm over",
      [
        [0.25, 0.25, 0.001],
        [0.25, 0.25, 1],
        [0.75, 0.25, 1],
      ],
      [],
    );
    crossing(
      "resting",
      [
        [0.25, 0.25, 0],
        [0.25, 0.25, 1],
        [0.75, 0.25, 1],
      ],
      [],
    );
    crossing(
      "shared edge",
      [
        [0, 0, 0],
        [1, 0, 0],
        [0, 0, 1],
      ],
      [],
    );

    crossing(
      "coplanar overlap",
      [
        [0.5, -0.5, 0],
        [0.5, 0.5, 0],
        [1.5, 0.5, 0],
      ],
      [{ triangle: 0, other: 0, coplanar: true }],
    );
    crossing(
      "coplanar bounds only",
      [
        [0.9, 0.9, 0],
        [1.5, 0.9, 0],
        [0.9, 1.5, 0],
      ],
      [],
    );
    crossing(
      "coplanar apart",
      [
        [5, 5, 0],
        [6, 5, 0],
        [5, 6, 0],
      ],
      [],
    );

    const bent: number[][] = [
      [1, 0, 0],
      [2, 0.01, 0.05],
      [1, 1.001, 0.03],
    ];
    for (const r of [0, 1, 2])
      crossing(
        `bent neighbour ${r}`,
        [...bent.slice(r), ...bent.slice(0, r)],
        [],
      );
    assert.deepStrictEqual(
      AutoMovieGeometryMeshCrossingQuery.measure(
        blade([
          [-0.07281415909528732, -0.5830061435699463, -0.06736848503351212],
          [-0.08017368614673615, -0.5966654419898987, -0.07248512655496599],
          [-0.08033677190542221, -0.5835632681846619, -0.06539095193147659],
        ]),
        blade([
          [-0.07291097939014435, -0.5704334378242493, -0.05966000258922577],
          [-0.08033677190542221, -0.5835632681846619, -0.06539095193147659],
          [-0.08007320761680602, -0.5711591839790344, -0.05790312588214874],
        ]),
      ),
      [],
      "skin neighbours",
    );
    crossing(
      "fold",
      [
        [1, 0, 0],
        [0.2, 0.2, -0.1],
        [0.3, 0.3, 0.1],
      ],
      one,
    );
  });

  test("accepts implicit and empty meshes and retains triangle ordinals without mutating inputs", (): void => {
    function mesh(positions: number[], indices: number[] | null): IAutoMovieMesh {
      return {
        positions,
        indices,
        normals: null,
        uvs: null,
        skin: null,
      };
    }
    function blade(corners: number[][]): IAutoMovieMesh {
      return mesh(corners.flat(), [0, 1, 2]);
    }
    const flat: IAutoMovieMesh = blade([
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    ]);
    const one: IAutoMovieMeshCrossing[] = [
      { triangle: 0, other: 0, coplanar: false },
    ];
    const through: IAutoMovieMesh = blade([
      [0.25, 0.25, -1],
      [0.25, 0.25, 1],
      [0.75, 0.25, 1],
    ]);

    assert.deepStrictEqual(
      AutoMovieGeometryMeshCrossingQuery.measure(flat, {
        ...through,
        indices: null,
      }),
      one,
      "no index buffer",
    );
    const broken: IAutoMovieMesh[] = [
      { ...flat, positions: [0, 0, 0, 1, 0] },
      { ...flat, indices: [0, 1] },
      { ...flat, indices: [0, 1, 9] },
    ];
    broken.forEach((bad: IAutoMovieMesh, i: number): void =>
      assert(
        throwsError(
          (): IAutoMovieMeshCrossing[] =>
            AutoMovieGeometryMeshCrossingQuery.measure(bad, through),
          "complete triangle buffers",
        ),
        `malformed ${i}`,
      ),
    );
    const empty: IAutoMovieMesh = mesh([], []);
    assert.deepStrictEqual(
      [
        AutoMovieGeometryMeshCrossingQuery.measure(empty, through),
        AutoMovieGeometryMeshCrossingQuery.measure(flat, empty),
      ],
      [[], []],
      "empty either side",
    );

    const pair: IAutoMovieMesh = mesh(
      [5, 5, 0, 6, 5, 0, 5, 6, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0],
      [0, 1, 2, 3, 4, 5],
    );
    const before: string = JSON.stringify(pair);
    assert.deepStrictEqual(
      AutoMovieGeometryMeshCrossingQuery.measure(pair, through),
      [{ triangle: 1, other: 0, coplanar: false }],
      "ordinal",
    );
    assert.deepStrictEqual(JSON.stringify(pair), before, "first mesh kept");
  });

  test("selects one or all pairs and recognizes a crossing immediately inside the authored tolerance", (): void => {
    function mesh(positions: number[], indices: number[] | null): IAutoMovieMesh {
      return {
        positions,
        indices,
        normals: null,
        uvs: null,
        skin: null,
      };
    }
    function blade(corners: number[][]): IAutoMovieMesh {
      return mesh(corners.flat(), [0, 1, 2]);
    }
    const flat: IAutoMovieMesh = blade([
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    ]);
    const one: IAutoMovieMeshCrossing[] = [
      { triangle: 0, other: 0, coplanar: false },
    ];

    const blades: IAutoMovieMesh = mesh(
      [
        0.2, 0.2, -1, 0.2, 0.2, 1, 0.3, 0.2, 1, 0.6, 0.2, -1, 0.6, 0.2, 1, 0.7,
        0.2, 1, 0.5, -0.1, 0, 0.5, 0.1, 0, 0.9, 0.1, 0,
      ],
      [0, 1, 2, 3, 4, 5, 6, 7, 8],
    );
    assert.deepStrictEqual(
      AutoMovieGeometryMeshCrossingQuery.measure(flat, blades, {
        allPairs: true,
      }).sort(
        (a: IAutoMovieMeshCrossing, b: IAutoMovieMeshCrossing): number =>
          a.other - b.other,
      ),
      [
        { triangle: 0, other: 0, coplanar: false },
        { triangle: 0, other: 1, coplanar: false },
        { triangle: 0, other: 2, coplanar: true },
      ],
      "complete",
    );
    assert.deepStrictEqual(
      AutoMovieGeometryMeshCrossingQuery.measure(flat, blades).length,
      1,
      "default",
    );
    assert.deepStrictEqual(
      AutoMovieGeometryMeshCrossingQuery.measure(flat, blades, { allPairs: false })
        .length,
      1,
      "explicit false",
    );
    assert.deepStrictEqual(
      AutoMovieGeometryMeshCrossingQuery.measure(
        flat,
        {
          ...blades,
          positions: blades.positions.map((v: number, i: number): number =>
            i % 3 === 2 ? v + 3 : v,
          ),
        },
        { allPairs: true },
      ),
      [],
      "complete lifted",
    );

    function vertical(y: number, low: number): IAutoMovieMesh {
      return mesh([0.25, y, low, 0.25, y, 1, 0.75, y, 1], [0, 1, 2]);
    }
    for (const allPairs of [false, true]) {
      function read(y: number, low: number): IAutoMovieMeshCrossing[] {
        return AutoMovieGeometryMeshCrossingQuery.measure(flat, vertical(y, low), {
          allPairs,
          interiorTolerance: 1e-9,
        });
      }
      assert.deepStrictEqual(
        read(0.25, -1e-13),
        [],
        `endpoint 1e-13 ${allPairs}`,
      );
      assert.deepStrictEqual(read(1e-13, -1), [], `edge 1e-13 ${allPairs}`);
      assert.deepStrictEqual(read(0.25, -1e-6), one, `endpoint 1e-6 ${allPairs}`);
      assert.deepStrictEqual(read(1e-6, -1), one, `edge 1e-6 ${allPairs}`);
    }
    assert.deepStrictEqual(
      AutoMovieGeometryMeshCrossingQuery.measure(flat, vertical(0.25, -1e-13), {
        interiorTolerance: 0,
      }),
      AutoMovieGeometryMeshCrossingQuery.measure(flat, vertical(0.25, -1e-13)),
      "tolerance 0 is the default",
    );
    for (const tolerance of [-1, 0.5])
      assert(
        throwsError(
          (): IAutoMovieMeshCrossing[] =>
            AutoMovieGeometryMeshCrossingQuery.measure(flat, vertical(0.25, -1), {
              interiorTolerance: tolerance,
            }),
          "Mesh crossing interior tolerance needs a [0, 0.5) value.",
        ),
        `tolerance ${tolerance} refused`,
      );
  });

  test("rebinds its prepared hierarchy to new positions without changing the original reads", (): void => {
    function mesh(positions: number[], indices: number[] | null): IAutoMovieMesh {
      return {
        positions,
        indices,
        normals: null,
        uvs: null,
        skin: null,
      };
    }
    function blade(corners: number[][]): IAutoMovieMesh {
      return mesh(corners.flat(), [0, 1, 2]);
    }
    const flat: IAutoMovieMesh = blade([
      [0, 0, 0],
      [1, 0, 0],
      [0, 1, 0],
    ]);
    const one: IAutoMovieMeshCrossing[] = [
      { triangle: 0, other: 0, coplanar: false },
    ];

    const through: IAutoMovieMesh = blade([
      [0.25, 0.25, -1],
      [0.25, 0.25, 1],
      [0.75, 0.25, 1],
    ]);

    const positions: number[] = [...through.positions, 2, 3, 4];
    const prepared: AutoMovieGeometryMeshCrossingQuery =
      AutoMovieGeometryMeshCrossingQuery.prepare({
        ...through,
        positions,
      });
    assert.deepStrictEqual(
      {
        targetIndex: throwsError(
          (): AutoMovieGeometryMeshCrossingQuery =>
            AutoMovieGeometryMeshCrossingQuery.prepare({
              ...through,
              indices: [0, 1, 99],
            }),
          "complete triangle buffers",
        ),
        subjectIndex: throwsError(
          (): IAutoMovieMeshCrossing[] =>
            prepared.measure({ ...flat, indices: [0, 1, 99] }),
          "complete triangle buffers",
        ),
      },
      { targetIndex: true, subjectIndex: true },
      "prepared query index admission",
    );

    const lifted: AutoMovieGeometryMeshCrossingQuery = prepared.withPositions(
      positions.map((coordinate: number, index: number): number =>
        index % 3 === 2 ? coordinate + 3 : coordinate,
      ),
    );
    assert.deepStrictEqual(
      [prepared.crosses(flat), lifted.crosses(flat), prepared.measure(flat)],
      [true, false, one],
      "independent refit",
    );
    assert.throws(
      (): AutoMovieGeometryMeshCrossingQuery => prepared.withPositions([0, 0, 0]),
      /cardinality/,
    );
    assert.throws(
      (): IAutoMovieMeshCrossing[] =>
        AutoMovieGeometryMeshCrossingQuery.measure(flat, through, {
          interiorTolerance: 0.5,
        }),
      /interior tolerance/,
    );
  });

  test("prepareSelf reports self-crossings, facing pairs, observer vertices and refuses invalid options", (): void => {
    const rest: IAutoMovieMesh = {
      positions: [
        0, 0, 0, 2, 0, 0, 0, 2, 0,
        0.5, 0.5, 0.2, 1.5, 0.5, 0.2, 0.5, 1.5, 0.2,
      ],
      indices: [0, 1, 2, 3, 4, 5],
      normals: null,
      uvs: null,
      skin: null,
    };
    let observedCount: number = 0;
    const selfQuery = AutoMovieGeometryMeshCrossingQuery.prepareSelf(
      rest,
      (vertices: readonly number[]): void => {
        observedCount = vertices.length;
      },
    );
    assert.equal(observedCount, 6);

    const facingRest = selfQuery(rest.positions, { margin: 0.5 });
    assert.deepStrictEqual(facingRest.crossings, []);
    assert.equal(facingRest.facing.length, 0);

    const flippedSecond: number[] = [
      0, 0, 0, 2, 0, 0, 0, 2, 0,
      0.5, 0.5, 0.2, 0.5, 1.5, 0.2, 1.5, 0.5, 0.2,
    ];
    const facingHit = selfQuery(flippedSecond, { margin: 0.5 });
    assert.equal(facingHit.crossings.length, 0);
    assert.equal(facingHit.facing.length, 1);
    assert.ok(Math.abs(facingHit.facing[0]!.distance - 0.2) <= 1e-12);

    const streamed: number[] = [];
    selfQuery(flippedSecond, {
      margin: 0.5,
      onFacing: (a: number, b: number): void => {
        streamed.push(a, b);
      },
    });
    assert.deepStrictEqual(streamed, [0, 1]);

    const pierced: number[] = [
      0, 0, 0, 2, 0, 0, 0, 2, 0,
      0.5, 0.5, -1, 0.5, 0.5, 1, 1.5, 0.5, 1,
    ];
    const crossed = selfQuery(pierced);
    assert.deepStrictEqual(crossed.crossings, [
      { triangle: 0, other: 1, coplanar: false },
    ]);

    assert.throws(() => selfQuery([0, 0, 0]), /vertex count/);
    assert.throws(
      () => selfQuery(rest.positions, { interiorTolerance: 0.5 }),
      /interior tolerance/,
    );
    assert.throws(
      () => selfQuery(rest.positions, { margin: -0.1 }),
      /nonnegative margin/,
    );
  });
});
