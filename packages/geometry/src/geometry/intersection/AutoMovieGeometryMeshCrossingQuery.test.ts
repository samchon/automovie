import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { throwsError } from "@automovie/config";
import { adjacentFloat64 } from "../../internal/binary64/binary64Operations/adjacentFloat64";
import { powerOfTwo } from "../../internal/binary64/binary64Operations/powerOfTwo";
import { AutoMovieGeometryMeshCrossingQuery } from "./AutoMovieGeometryMeshCrossingQuery";
import type { IAutoMovieMesh, IAutoMovieMeshCrossing } from "@automovie/interface";

describe("AutoMovieGeometryMeshCrossingQuery", () => {
  test("prunes resident crossing trees without rereading subject bounds", () => {
    for (const n of [64, 128]) {
      let reads = 0;
      const triangles = (wall: boolean, shift: number) => Array.from({ length: n }, (_, i) => {
        const x = 4 * i + shift;
        return wall ? [x + 0.5, 0.25, -1, x + 0.5, 0.75, -1, x + 0.5, 0.5, 1]
          : [x, 0, 0, x + 2, 0, 0, x, 2, 0];
      }).flat();
      const mesh = (positions: number[]): IAutoMovieMesh => ({
        positions, indices: null, normals: null, uvs: null, skin: null,
      });
      const counted = (p: number[]) => new Proxy(p, {
        get(values, key, receiver) {
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(values, key, receiver);
        },
      });
      const floor = triangles(false, 0);
      const wall = triangles(true, 0);
      const target = AutoMovieGeometryMeshCrossingQuery.prepare(mesh(counted(floor)));
      const subject = AutoMovieGeometryMeshCrossingQuery.prepare(mesh(counted(wall)));
      assert.equal(reads, 2 * floor.length);
      let nodes = 0, boxes = 0, primitives = 0;
      const tree = target["snapshot"].hierarchy!;
      function observe(node: typeof tree): void {
        const low = node.low;
        Object.defineProperty(node, "low", { get() { ++nodes; return low; } });
        if (node.type === "leaf") {
          for (const entry of node.triangles) {
            const bounds = entry.low, corners = entry.corners;
            Object.defineProperty(entry, "low", { get() { ++boxes; return bounds; } });
            Object.defineProperty(entry, "corners", { get() { ++primitives; return corners; } });
          }
        } else {
          observe(node.left);
          observe(node.right);
        }
      }
      observe(tree);
      let subjectBoxes = 0;
      for (const entry of subject["snapshot"].triangles) {
        const bounds = entry.low;
        Object.defineProperty(entry, "low", { get() { ++subjectBoxes; return bounds; } });
      }
      for (const shift of [0, 4 * n, 0]) {
        const p = triangles(true, shift);
        const current = shift ? subject.withPositions(p) : subject;
        nodes = boxes = primitives = subjectBoxes = 0;
        assert.equal(target.crosses(current), !shift);
        assert.equal(reads, 2 * floor.length);
        assert.ok(subjectBoxes <= 3, String(subjectBoxes));
        // One branch path, its siblings and a leaf of up to twelve faces.
        assert.ok(nodes <= 2 + 2 * (32 - Math.clz32(n - 1)), String(nodes));
        assert.ok(boxes <= 12 && primitives <= 1);
        const expected = shift ? [] : Array.from({ length: n }, (_, triangle) =>
          ({ triangle, other: triangle, coplanar: false }));
        nodes = boxes = primitives = 0;
        assert.deepEqual(target.measure(mesh(p), { allPairs: true }), expected);
        assert.ok(nodes <= 1 + n * (1 + 2 * (32 - Math.clz32(n - 1))));
        assert.ok(boxes <= 12 * n);
        assert.equal(primitives, expected.length);
        // The vertical blades have one fixed X coordinate. Only a floor spanning
        // that coordinate can meet one, and then the two plane hits are interior.
        let pairs = 0;
        const brute: IAutoMovieMeshCrossing[] = [];
        for (let triangle = 0; triangle < n; ++triangle) {
          const x = p[9 * triangle]!;
          for (let other = 0; other < n; ++other) {
            ++pairs;
            if (x > floor[9 * other]! && x < floor[9 * other + 3]!)
              brute.push({ triangle, other, coplanar: false });
          }
        }
        assert.deepEqual(brute, expected);
        assert.ok(pairs > 12 * n);
        assert.deepEqual(AutoMovieGeometryMeshCrossingQuery.measure(mesh(p), mesh(floor), { allPairs: true }), expected);
      }
    }
  });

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

  test("gives the same answers to a prepared subject, a raw one and an existence question", (): void => {
    const mesh = (positions: number[]): IAutoMovieMesh => ({
      positions, indices: null, normals: null, uvs: null, skin: null,
    });
    // Twelve floor tiles of 2 m, in two rows. Blades stand in the first row, the
    // second through two tiles, and one patch lies in the plane of the other row.
    const tiles: number[] = [];
    for (let i = 0; i < 6; ++i)
      for (const y of [0, 2]) tiles.push(2 * i, y, 0, 2 * i + 2, y, 0, 2 * i, y + 2, 0);
    const blade = (x: number, y: number, end: number): number[] =>
      [x, y, -1, x, y, 1, end, y, 1];
    const subject: number[] = [
      ...blade(0.5, 0.5, 0.75), ...blade(4.25, 0.25, 9.5), ...blade(40, 0.5, 41),
      6.25, 2.25, 0, 6.75, 2.25, 0, 6.25, 2.75, 0,
    ];
    const target = AutoMovieGeometryMeshCrossingQuery.prepare(mesh(tiles));
    // The tile at x = 2 i has the ordinal 2 i in the first row and 2 i + 1 in the other.
    // The second blade meets the floor from x = 4.25 to its slanted edge at 6.875.
    const complete: IAutoMovieMeshCrossing[] = [
      { triangle: 0, other: 0, coplanar: false },
      { triangle: 1, other: 4, coplanar: false },
      { triangle: 1, other: 6, coplanar: false },
      { triangle: 3, other: 7, coplanar: true },
    ];
    const accept = (): boolean => true;
    const refuse = (): boolean => false;
    for (const shift of [0, 100]) {
      const positions = subject.map((value, k) => k % 3 === 1 ? value + shift : value);
      const raw = mesh(positions);
      const prepared = AutoMovieGeometryMeshCrossingQuery.prepare(raw);
      const every = shift === 0 ? complete : [];
      const single = every.filter((hit) => hit.other !== 6);
      for (const [options, expected] of [
        [undefined, single],
        [{ interiorTolerance: 1e-3 }, single],
        [{ allPairs: true }, every],
        [{ allPairs: true, acceptTransversePoint: accept }, every],
      ] as const) {
        assert.deepEqual(target.measure(raw, options), expected);
        assert.deepEqual(target.measure(prepared, options), expected);
        assert.equal(target.crosses(raw, options), shift === 0);
        assert.equal(target.crosses(prepared, options), shift === 0);
      }
      // A classifier that refuses every point leaves the patch in the plane alone.
      const flat = { allPairs: true, acceptTransversePoint: refuse };
      assert.deepEqual(target.measure(prepared, flat), every.filter((hit) => hit.coplanar));
      assert.equal(target.crosses(prepared, flat), shift === 0);
    }
  });

  test("keeps every kind of contact at both ends of the size range", (): void => {
    const floor: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
    const kinds: readonly (readonly [string, number[], boolean | null])[] = [
      ["through", [0.25, 0.25, -1, 0.25, 0.25, 1, 0.75, 0.25, 1], false],
      ["just through", [0.25, 0.25, -(2 ** -40), 0.25, 0.25, 1, 0.75, 0.25, 1], false],
      ["resting", [0.25, 0.25, 0, 0.25, 0.25, 1, 0.75, 0.25, 1], null],
      ["just above", [0.25, 0.25, 2 ** -40, 0.25, 0.25, 1, 0.75, 0.25, 1], null],
      ["parallel above", [0.125, 0.125, 0.25, 0.5, 0.125, 0.25, 0.125, 0.5, 0.25], null],
      ["parallel just above", [0.125, 0.125, 2 ** -40, 0.5, 0.125, 2 ** -40, 0.125, 0.5, 2 ** -40], null],
      ["in the plane", [0.5, -0.5, 0, 0.5, 0.25, 0, 1.5, 0.25, 0], true],
      ["beside in the plane", [0.75, 0.75, 0, 1.5, 0.75, 0, 0.75, 1.5, 0], null],
      ["shared edge", [0, 0, 0, 1, 0, 0, 0, 0, 1], null],
    ];
    for (const exponent of [-300, -200, 0, 200, 300]) {
      const size: number = powerOfTwo(exponent);
      const mesh = (positions: number[]): IAutoMovieMesh => ({
        positions: positions.map((value) => value * size),
        indices: null, normals: null, uvs: null, skin: null,
      });
      const target = AutoMovieGeometryMeshCrossingQuery.prepare(mesh(floor));
      for (const [label, corners, coplanar] of kinds) {
        const name = `${label} at 2^${exponent}`;
        const expected: IAutoMovieMeshCrossing[] =
          coplanar === null ? [] : [{ triangle: 0, other: 0, coplanar }];
        const subject = mesh(corners);
        assert.deepEqual(AutoMovieGeometryMeshCrossingQuery.measure(subject, mesh(floor)), expected, name);
        assert.deepEqual(target.measure(AutoMovieGeometryMeshCrossingQuery.prepare(subject)), expected, name);
        assert.equal(target.crosses(subject), coplanar !== null, name);
        // The shared edge joins the two faces of one mesh, which are neighbours then.
        const both = mesh([...floor, ...corners]);
        assert.deepEqual(
          AutoMovieGeometryMeshCrossingQuery.prepareSelf(both)(both.positions).crossings,
          expected.map((hit) => ({ ...hit, other: 1 })),
          `${name}, in one mesh`,
        );
      }
    }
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

  test("prepareSelf compares the facing gap before rounding its square or its length", (): void => {
    // The first sheet ends at x = 0. The second starts at x = offset, one unit higher.
    const sheets = (offset: number): number[] => [
      0, 0, 0, 0, 1, 0, -1, 0, 0,
      offset, 0, 1, offset, 1, 1, 1, 0, 1,
    ];
    const measure = AutoMovieGeometryMeshCrossingQuery.prepareSelf({
      positions: sheets(0), indices: null, normals: null, uvs: null, skin: null,
    });
    for (const exponent of [0, -600, 600, 0]) {
      const size: number = powerOfTwo(exponent);
      const at: number[] = sheets(0).map((value) => value * size);
      const above: number = adjacentFloat64(size, true);
      const pair = [{ triangle: 0, other: 1, distance: size }];
      assert.deepEqual(measure(at, { margin: size }).facing, pair);
      assert.deepEqual(measure(at, { margin: Infinity }).facing, pair);
      assert.deepEqual(measure(at, { margin: adjacentFloat64(size, false) }).facing, []);
      // sqrt(1 + 2^-54) lies strictly between 1 and the midpoint to its successor.
      const past: number[] = sheets(powerOfTwo(-27)).map((value) => value * size);
      assert.deepEqual(measure(past, { margin: size }).facing, []);
      assert.deepEqual(measure(past, { margin: above }).facing, pair);
    }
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

  test("separates a shared corner from a proper crossing in both directions and tracks target edits", (): void => {
    const blade = (corners: number[][]): IAutoMovieMesh => ({
      positions: corners.flat(), indices: [0, 1, 2], normals: null, uvs: null, skin: null,
    });
    const flat: IAutoMovieMesh = blade([[0, 0, 0], [1, 0, 0], [0, 1, 0]]);
    const corner: IAutoMovieMesh = blade([[0, 0, 0], [0, 1, 1], [1, 0, 1]]);
    const through: IAutoMovieMesh = blade([[0.25, 0.25, -1], [0.25, 0.25, 1], [0.75, 0.25, 1]]);
    const lifted: IAutoMovieMesh = blade([[0.25, 0.25, 1], [0.25, 0.25, 2], [0.75, 0.25, 2]]);
    assert.deepStrictEqual(AutoMovieGeometryMeshCrossingQuery.measure(flat, corner), []);
    assert.deepStrictEqual(AutoMovieGeometryMeshCrossingQuery.measure(corner, flat), []);
    const expected: IAutoMovieMeshCrossing[] = [{ triangle: 0, other: 0, coplanar: false }];
    assert.deepStrictEqual(AutoMovieGeometryMeshCrossingQuery.measure(flat, through), expected);
    assert.deepStrictEqual(AutoMovieGeometryMeshCrossingQuery.measure(through, flat), expected);
    const prepared = AutoMovieGeometryMeshCrossingQuery.prepare(lifted);
    assert.equal(prepared.crosses(flat), false);
    const edited = prepared.withPositions(through.positions);
    assert.equal(edited.crosses(flat), true);
    assert.deepStrictEqual(edited.measure(flat), expected);
    const undone = edited.withPositions(lifted.positions);
    assert.equal(undone.crosses(flat), false);
    assert.deepStrictEqual(undone.measure(flat), []);
    assert.deepStrictEqual(prepared.measure(flat), [], "original prepared target unchanged");
  });
});
