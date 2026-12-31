import * as AutoMovieGeometryMeshInspectionOperations from "../../operations/AutoMovieGeometryMeshInspectionOperations";
import { AutoMovieGeometryMetaball } from "./AutoMovieGeometryMetaball";
import { nclose } from "@automovie/config";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
  IAutoMovieMetaball,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

function ball(
  id: string,
  center: AutoMovieVector3Tuple = [0, 0, 0],
  radius: number = 1,
  strength: number = 8,
): IAutoMovieMetaball.IBall {
  return { id, center, radius, strength };
}

function field(...balls: IAutoMovieMetaball.IBall[]): AutoMovieGeometryMetaball.IPrepared {
  return AutoMovieGeometryMetaball.prepare({ version: 1, balls });
}

function closed(
  prepared: AutoMovieGeometryMetaball.IPrepared,
  spacing: number,
  components: number,
): IAutoMovieMesh {
  const result = prepared.extract({ spacing });
  if (!result.success) assert.fail(result.errors.map((e) => e.message).join(", "));
  const mesh: IAutoMovieMesh = result.value;
  const topology = AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology(mesh);
  assert.ok(topology.watertight);
  assert.ok(topology.volume > 0);
  assert.equal(topology.degenerate, 0);
  const pieces = AutoMovieGeometryMeshInspectionOperations.measureMeshPieces(mesh);
  assert.equal(pieces.length, components);
  assert.ok(pieces.every((p) => p.consistentlyWound && p.manifold && p.euler === 2));
  assert.equal(mesh.uvs, null);
  assert.ok(mesh.indices && mesh.normals);
  // Raw edge counts catch disconnected copies that position welding hides.
  const edges: Map<string, number> = new Map();
  for (let i: number = 0; i < mesh.indices.length; ++i) {
    const a: number = mesh.indices[i]!;
    const b: number = mesh.indices[i % 3 === 2 ? i - 2 : i + 1]!;
    const key: string = [Math.min(a, b), Math.max(a, b)].join(",");
    edges.set(key, (edges.get(key) ?? 0) + 1);
  }
  for (const count of edges.values()) assert.equal(count, 2);
  return mesh;
}

describe("AutoMovieGeometryMetaball", () => {
  test("bounds density over whole faces and checks each tolerance on reuse", () => {
    const prepared = field(ball("a"));
    const spacing: number = 0.5;
    const coarse = prepared.extract({ spacing });
    assert.ok(coarse.success);
    // A mixed cell touches the peak (8) and the level (1).
    const strict = prepared.extract({ spacing, maxDensityError: 0 });
    assert.ok(!strict.success);
    assert.deepEqual(strict.value, coarse.value);
    assert.equal(strict.errors.length, 1);
    assert.equal(strict.errors[0]!.type, "unresolved");
    assert.equal(strict.errors[0]!.value, 7);
    assert.equal(strict.errors[0]!.path, "options.maxDensityError");
    assert.deepEqual(prepared.extract({ spacing, maxDensityError: 7 }), coarse);
    assert.deepEqual(field(ball("a")).extract({ spacing, maxDensityError: 0 }), strict);
    assert.throws(() => prepared.extract({ spacing, maxDensityError: -1 }), RangeError);
    const fine = prepared.extract({ spacing: 0.25, maxDensityError: 6 });
    assert.ok(fine.success);
    for (const [mesh, limit] of [[coarse.value, 7], [fine.value, 6]] as const) {
      const { positions, indices } = mesh;
      assert.ok(indices);
      let largest: number = 0;
      for (let i: number = 0; i < indices.length; i += 3) {
        const centre: AutoMovieVector3Tuple = [0, 0, 0];
        for (let j: number = i; j < i + 3; ++j) {
          const k: number = 3 * indices[j]!;
          const vertex: AutoMovieVector3Tuple = [
            positions[k]!, positions[k + 1]!, positions[k + 2]!,
          ];
          assert.ok(Math.abs(prepared.density(vertex) - 1) <= limit);
          for (let axis: number = 0; axis < 3; ++axis)
            centre[axis] = centre[axis]! + vertex[axis]! / 3;
        }
        largest = Math.max(largest, Math.abs(prepared.density(centre) - 1));
      }
      assert.ok(largest > 0 && largest <= limit);
    }
  });

  test("never re-reads source coefficients during point or extraction queries", (): void => {
    let reads: number = 0;
    let strength: number = 8;
    const source: IAutoMovieMetaball.IBall = {
      id: "support", center: [0, 0, 0], radius: 1,
      get strength(): number {
        ++reads;
        return strength;
      },
    };
    const initial: AutoMovieGeometryMetaball.IPrepared = field(source);
    strength = 4;
    const edited: AutoMovieGeometryMetaball.IPrepared = field(source);
    assert.equal(reads, 2);
    for (const prepared of [initial, edited, edited, initial]) {
      const expected: number = prepared === initial ? 8 : 4;
      assert.equal(prepared.density([0, 0, 0]), expected);
      assert.equal(prepared.sample([0, 0, 0]).density, expected);
      assert.equal(prepared.density([1, 0, 0]), 0);
      const limited: ReturnType<typeof prepared.extract> =
        prepared.extract({ spacing: 0.25, maxEvaluations: 2 });
      assert.ok(!limited.success);
      assert.match(limited.errors[0]!.message, /interval subdivision/);
    }
    assert.equal(reads, 2);
  });

  test("keeps density-only reads identical across hierarchy changes and edits", (): void => {
    for (const count of [12, 13, 27]) {
      const balls: IAutoMovieMetaball.IBall[] = Array.from({ length: count },
        (_: unknown, i: number): IAutoMovieMetaball.IBall =>
          ball(String(i), [i / count, 0, 0], 0.875, 1 + i / count));
      const before: AutoMovieGeometryMetaball.IPrepared = field(...balls);
      const original: number = before.density([0, 0, 0]);
      balls[0]!.strength = 3;
      const after: AutoMovieGeometryMetaball.IPrepared = field(...balls);
      assert.equal(before.density([0, 0, 0]), original);
      assert.notEqual(after.density([0, 0, 0]), original);
      for (const prepared of [before, after])
        for (const x of [0.52, 1, -0.875, 0, 0.52, 2])
          assert.equal(prepared.density([x, 0, 0]), prepared.sample([x, 0, 0]).density);
    }
  });

  test("reads an isolated translated ball through an immutable snapshot", () => {
    const source = ball("left", [3, 0, 0], 2);
    const prepared = field(source);
    assert.equal(source.center[0], 3);
    source.center[0] = 4;
    source.strength = 2;
    const center = prepared.sample([3, 0, 0]);
    assert.equal(center.density, 8);
    assert.equal(center.normal, null);
    assert.equal(center.stationaryThreshold, false);
    for (const sign of [-1, 1]) {
      const surface = prepared.sample([3 + sign * Math.SQRT2, 0, 0]);
      assert.ok(nclose(surface.density, 1, 1e-14));
      assert.ok(nclose(surface.normal![0], sign, 1e-14));
      for (const x of [2, 3]) {
        const outside = prepared.sample([3 + sign * x, 0, 0]);
        assert.equal(outside.density, 0);
        assert.ok(outside.gradient.every((v) => v === 0));
      }
    }
  });

  test("differentiates a blend across a hierarchy split in stable ID order", () => {
    const balls = Array.from({ length: 15 }, (_, i) =>
      ball(String(i), [i - 7, 0, 0], 1.5),
    );
    const a = field(...balls);
    const b = field(...balls.reverse());
    const p: AutoMovieVector3Tuple = [0.25, -0.4, 0.1];
    const sample = a.sample(p);
    assert.equal(sample.density, b.sample(p).density);
    assert.equal(sample.density, a.sample(p).density);
    assert.ok(sample.density > field(ball("a", [0, 0, 0], 1.5)).sample(p).density);
    // Central differences balance double-precision cancellation and O(h²).
    const h: number = 1e-5;
    for (let i: number = 0; i < 3; ++i) {
      const u: AutoMovieVector3Tuple = [...p];
      const v: AutoMovieVector3Tuple = [...p];
      u[i] = p[i]! + h;
      v[i] = p[i]! - h;
      const slope: number = (a.sample(u).density - a.sample(v).density) / (2 * h);
      assert.ok(nclose(sample.gradient[i]!, slope, 1e-8));
    }
  });

  test("refuses duplicate keys and invalid coefficients", () => {
    assert.throws(() => field(ball("x"), ball("x")), RangeError);
    assert.throws(() => field(ball("  ")), RangeError);
    const prepared: AutoMovieGeometryMetaball.IPrepared = field(ball("a"));
    for (const n of [0, -1]) {
      assert.throws(() => field(ball("a", [0, 0, 0], n)), RangeError);
      assert.throws(() => field(ball("a", [0, 0, 0], 1, n)), RangeError);
      assert.throws(() => prepared.extract({ spacing: n }), RangeError);
    }
  });

  test("rejects overflow in the support, gradient and combined density bounds", () => {
    const limit: number = Number.MAX_VALUE;
    assert.throws(() => field(ball("a", [limit, 0, 0], limit)), RangeError);
    assert.throws(() => field(ball("a", [0, 0, 0], Number.MIN_VALUE)), RangeError);
    // Each element alone has a representable peak and gradient.
    const a: IAutoMovieMetaball.IBall = ball("a", [0, 0, 0], 16, limit);
    assert.equal(field(a).sample([0, 0, 0]).density, limit);
    assert.throws(() => field(a, { ...a, id: "b" }), RangeError);
  });

  test("shares exact lattice vertices across tiles and points normals outward", () => {
    // At x=1 the cubic factor is 27/64, placing a regular root at a grid vertex.
    const prepared = field(ball("a", [0, 0, 0], 2, 64 / 27));
    const mesh: IAutoMovieMesh = closed(prepared, 0.25, 1);
    const repeat = prepared.extract({ spacing: 0.25 });
    assert.deepEqual(mesh.indices, repeat.value?.indices);
    let pole: number = 0;
    for (let i: number = 0; i < mesh.positions.length; i += 3) {
      const x: number = mesh.positions[i]!;
      const y: number = mesh.positions[i + 1]!;
      const z: number = mesh.positions[i + 2]!;
      if (x === 1 && y === 0 && z === 0) ++pole;
      const radius: number = Math.hypot(x, y, z);
      const dot: number = x * mesh.normals![i]! + y * mesh.normals![i + 1]! +
        z * mesh.normals![i + 2]!;
      assert.ok(nclose(dot, radius, 1e-12));
    }
    assert.equal(pole, 1);
  });

  test("distinguishes a connected blend and two independent closed components", () => {
    closed(field(ball("a"), ball("b", [0.5, 0, 0])), 0.125, 1);
    closed(field(ball("a"), ball("b", [2.5, 0, 0])), 0.25, 2);
    assert.equal(field(ball("a")).sample([0, 0, 0]).density, 8);
    assert.equal(field(ball("b")).sample([0, 0, 0]).density, 8);
  });

  test("reports stationary centres, a symmetric saddle and an empty level set", () => {
    const peak = field(ball("a", [0, 0, 0], 1, 1));
    assert.ok(peak.sample([0, 0, 0]).stationaryThreshold);
    const saddle = field(
      ball("a", [-0.5, 0, 0], 1, 32 / 27),
      ball("b", [0.5, 0, 0], 1, 32 / 27),
    );
    for (const prepared of [peak, saddle]) {
      const result = prepared.extract({ spacing: 0.25 });
      assert.ok(!result.success && result.errors.some((e) => e.type === "singular"));
    }
    const empty = field(ball("a", [0, 0, 0], 1, 0.5)).extract({ spacing: 0.25 });
    assert.ok(!empty.success && empty.errors[0]!.type === "empty");
  });

  test("flags a hidden component and retains the resolved surface", () => {
    const small = field(ball("a"), ball("b", [2.125, 0.125, 0.125], 0.05));
    const result = small.extract({ spacing: 0.25 });
    assert.ok(!result.success && result.errors.some((e) => e.type === "unresolved"));
    assert.ok(result.value && AutoMovieGeometryMeshInspectionOperations.inspectMeshTopology(result.value).watertight);
  });

  test("detects an unsampled gap after a crossing misses both supports", () => {
    // At x=0.8 the two unit supports sum to less than one. Both adjacent
    // lattice centres x=0.6 and 1.2 lie inside the lobes.
    const gap = field(ball("a"), ball("b", [1.6, 0, 0]));
    assert.ok(gap.sample([0.8, 0, 0]).density < 1);
    const result = gap.extract({ spacing: 0.6 });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    // The first lobe loses a normal below z = 0, before the gap at z = 0.
    assert.deepEqual(result.errors.map((e) => e.type), ["unresolved", "unresolved"]);
    assert.match(result.errors[0]!.message, /no surface normal/);
    assert.match(result.errors[1]!.message, /hidden crossing/);
  });

  test("reports a hidden gap on each face diagonal and the cube diagonal", () => {
    // Three grid steps separate the centres along each changing axis.
    // The middle edge joins two interior points across an exterior midpoint.
    const steps: AutoMovieVector3Tuple[] = [
      [0.4, 0.4, 0], [0.4, 0, 0.4], [0, 0.4, 0.4], [0.3, 0.3, 0.3],
    ];
    for (const [x, y, z] of steps) {
      const spacing: number = Math.max(x, y, z);
      const prepared = field(ball("a"), ball("b", [3 * x, 3 * y, 3 * z]));
      assert.ok(prepared.sample([x, y, z]).density > 1);
      assert.ok(prepared.sample([2 * x, 2 * y, 2 * z]).density > 1);
      assert.ok(prepared.sample([1.5 * x, 1.5 * y, 1.5 * z]).density < 1);
      const result = prepared.extract({ spacing });
      assert.ok(!result.success);
      assert.ok(result.errors.some((error) =>
        error.type === "unresolved" && error.message.includes("hidden crossing"),
      ));
    }
  });

  test("charges coverage checks after a crossing loses its normal", () => {
    const prepared: AutoMovieGeometryMetaball.IPrepared = field(ball("a"));
    // The first mixed cell lies in the second layer of a 6 × 6 × 6 grid.
    // 160 queries reach its diagonal but cannot cover all 216 cells.
    const limited = prepared.extract({ spacing: 0.6, maxEvaluations: 160 });
    assert.ok(!limited.success);
    assert.equal(limited.value, null);
    assert.deepEqual(limited.errors.map((e) => e.type), ["unresolved", "budget"]);
    assert.match(limited.errors[1]!.message, /maxEvaluations/);
    const complete = prepared.extract({ spacing: 0.6 });
    assert.ok(!complete.success);
    assert.equal(complete.value, null);
    assert.deepEqual(complete.errors.map((e) => e.type), ["unresolved"]);
    assert.match(complete.errors[0]!.message, /no surface normal/);
  });

  test("discards a closed component when a later component loses a normal", () => {
    const first: IAutoMovieMetaball.IBall = ball("a", [0, 0, 0], 2.4);
    closed(field(first), 0.6, 1);
    const result = field(first, ball("b", [0, 0, 6])).extract({ spacing: 0.6 });
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.match(result.errors[0]!.message, /no surface normal/);
  });

  test("refuses unsafe grids and exhausted budgets without returning open surfaces", () => {
    const prepared = field(ball("a"));
    for (const options of [
      { spacing: 1e-100 },
      { spacing: 0.2, maxCells: 10 },
      { spacing: 0.2, maxEvaluations: 1 },
      { spacing: 0.2, maxVertices: 1 },
      { spacing: 0.2, maxTriangles: 1 },
      { spacing: 0.2, maxBytes: 8 },
    ]) {
      const result = prepared.extract(options);
      assert.ok(!result.success && result.errors.some((e) => e.type === "budget"));
      assert.equal(result.value, null);
    }

    assert.throws(() => field(ball("a", [0, 0, 0], 0, 1)), RangeError);
    assert.throws(() => field(ball("a", [0, 0, 0], 1, 0)), RangeError);
  });
});

test("metaball preparation captures one center per support and shares each hierarchy across probes", () => {
  for (const n of [16, 32]) {
    let reads = 0;
    let builds = 0;
    let ids = 0;
    const values = Array.from({ length: n }, (_, i) => 4 * i);
    const balls = values.map((_, i) => ball(String(i), new Proxy<AutoMovieVector3Tuple>([0, 0, 0], {
      get(target, key, receiver) {
        if (key === "0" || key === "1" || key === "2") ++reads;
        return key === "0" ? values[i]! : Reflect.get(target, key, receiver);
      },
    })));
    balls.forEach((value, i) => Object.defineProperty(value, "id", {
      get(): string { ++ids; return String(i); },
    }));
    const original = globalThis.Float64Array;
    globalThis.Float64Array = new Proxy(original, {
      construct(target, args) {
        // Each non-leaf hierarchy unpacks the low, high and centre XYZ rows once.
        if (args[0] === 9 * n) ++builds;
        return Reflect.construct(target, args);
      },
    });
    try {
      const first = field(...balls);
      const probe: AutoMovieVector3Tuple = [0, 0, 0];
      assert.equal(first.sample(probe).density, 8);
      assert.equal(ids, n);
      assert.ok(reads <= 3 * n, `${reads} coordinate reads for ${n} balls`);
      for (const x of [2, 0]) {
        values[0] = x;
        const before = builds;
        reads = 0;
        const current = AutoMovieGeometryMetaball.prepare({ version: 1, balls }, first);
        assert.ok(builds - before <= 1);
        const after = builds;
        const captured = reads;
        const names = ids;
        assert.ok(captured <= 3 * n);
        for (let i = 0; i < n; ++i) {
          assert.equal(current.density(probe), x === 0 ? 8 : 0);
          assert.equal(current.sample(probe).density, current.density(probe));
          assert.equal(first.density(probe), 8);
        }
        assert.equal(builds, after);
        assert.equal(reads, captured);
        assert.equal(ids, names);
        const cold = field(...balls);
        assert.deepEqual(current.sample(probe), cold.sample(probe));
        assert.deepEqual(current.extract({ spacing: 0.25, maxEvaluations: 1 }),
          cold.extract({ spacing: 0.25, maxEvaluations: 1 }));
        const start = builds;
        for (let i = 0; i < n; ++i) field(...balls).density(probe);
        assert.ok(builds - start > 1);
      }
    } finally {
      globalThis.Float64Array = original;
    }
  }
});

test("a hidden hollow invalidates the volume even on a retained tile and after undo", () => {
  const grid = (coords: number[]): AutoMovieVector3Tuple[] => coords.flatMap((x) =>
    coords.flatMap((y) => coords.map((z): AutoMovieVector3Tuple => [x, y, z])),
  );
  const shell = [
    ...grid([0.5, -0.5, -1.5, 1.5]).map((p, i) => ball(String(i), p, 1.08, 2.1)),
    ...grid([-1, 0, 1]).filter((p) => p.some((v) => v !== 0))
      .map((p, i) => ball(`fill${i}`, p, 0.8, 30)),
  ];
  const hollow: IAutoMovieMetaball = { version: 1, balls: shell };
  const empty = AutoMovieGeometryMetaball.prepare(hollow);
  assert.ok(empty.density([0, 0, 0]) < 1);
  for (const p of grid([-0.5, 0.5])) assert.ok(empty.density(p) > 1);
  const result = empty.extract({ spacing: 1 });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((e) => e.type), ["unresolved"]);
  assert.match(result.errors[0]!.message, /hidden crossing/);
  assert.ok(result.value !== null);
  assert.deepEqual(empty.extract({ spacing: 1 }), result);
  const filled = AutoMovieGeometryMetaball.prepare({
    version: 1, balls: [...shell, ball("centre", [0, 0, 0], 0.8, 30)],
  }, empty);
  const solid = filled.extract({ spacing: 1 });
  assert.ok(solid.success);
  assert.deepEqual(solid.value, result.value);
  assert.deepEqual(AutoMovieGeometryMetaball.prepare(hollow, filled).extract({ spacing: 1 }), result);
});

test("a changing center getter cannot separate the kernel from its support box", () => {
  let x = 0;
  const center: AutoMovieVector3Tuple = [0, 0, 0];
  Object.defineProperty(center, 0, { get(): number { return 4 * x++; } });
  const prepared = field(ball("one", center));
  assert.equal(prepared.density([0, 0, 0]), 8);
  assert.equal(prepared.density([4, 0, 0]), 0);
  assert.equal(x, 1);
});

test("exposes explicit frontier without hidden symbols and reuses unchanged tiles across local edit and undo", () => {
  const makeModel = (middleRadius: number): IAutoMovieMetaball => ({
    version: 1,
    balls: [
      ball("a", [0, 0, 0], 1.0, 8),
      ball("b", [4, 0, 0], middleRadius, 8),
      ball("c", [8, 0, 0], 1.0, 8),
    ],
  });
  const base = AutoMovieGeometryMetaball.prepare(makeModel(1.0));
  assert.deepEqual(Object.getOwnPropertySymbols(base), []);
  const frontierBefore = base.frontier;
  assert.equal(frontierBefore, undefined);
  const first = base.extract({ spacing: 0.25 });
  assert.equal(first.success, true);
  const frontierAfter = base.frontier;
  assert.ok(frontierAfter !== undefined && frontierAfter.tiles.size > 0);

  // Local edit passes previous explicitly, retains unchanged tiles, and matches fresh cold extraction.
  const edited = AutoMovieGeometryMetaball.prepare(makeModel(0.92), base);
  assert.deepEqual(Object.getOwnPropertySymbols(edited), []);
  assert.equal(edited.frontier, base.frontier);
  const incEdit = edited.extract({ spacing: 0.25 });
  const coldEdit = AutoMovieGeometryMetaball.prepare(makeModel(0.92)).extract({ spacing: 0.25 });
  assert.equal(incEdit.success, true);
  assert.equal(coldEdit.success, true);
  assert.deepEqual(incEdit.value, coldEdit.value);
  assert.notDeepEqual(incEdit.value, first.value);

  // Undo restores original mesh bit-for-bit against cold extraction.
  const undone = AutoMovieGeometryMetaball.prepare(makeModel(1.0), edited);
  const incUndo = undone.extract({ spacing: 0.25 });
  assert.equal(incUndo.success, true);
  assert.deepEqual(incUndo.value, first.value);
});

test("an extraction that keeps nothing gives the mesh and the findings of one that does", () => {
  const model = (radius: number): IAutoMovieMetaball => ({
    version: 1,
    balls: [ball("a", [0, 0, 0], 1, 8), ball("b", [4, 0, 0], radius, 8)],
  });
  // No face of a curved surface has the density of the level throughout, so the second call has a finding.
  for (const options of [{ spacing: 0.25 }, { spacing: 0.25, maxDensityError: 0 }]) {
    const kept = AutoMovieGeometryMetaball.prepare(model(1));
    const dropped = AutoMovieGeometryMetaball.prepare(model(1));
    const result = kept.extract(options);
    assert.equal(result.success, options.maxDensityError === undefined);
    assert.deepEqual(dropped.extract({ ...options, retain: false }), result);
    assert.ok(kept.frontier !== undefined);
    assert.equal(dropped.frontier, undefined);

    // After an edit it still reads what the reader before it kept, and leaves that in place.
    const edited = AutoMovieGeometryMetaball.prepare(model(0.92), kept);
    assert.deepEqual(
      edited.extract({ ...options, retain: false }),
      AutoMovieGeometryMetaball.prepare(model(0.92)).extract(options),
    );
    assert.equal(edited.frontier, kept.frontier);
  }
});
