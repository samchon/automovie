import {
  AutoMovieEngineGeometry as Geometry,
  AutoMovieEngineNaturalSpline as NaturalSpline,
  AutoMovieEngineSweep,
} from "@automovie/engine";
import type {
  IAutoMovieSubdivisionStencil,
  IAutoMovieSurfaceRegistry,
  IAutoMovieSweep,
  IAutoMovieSweepRig,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";

function parameterRig(size: number): IAutoMovieSweepRig {
  const section: IAutoMovieSweep.IStation["section"] = {
    type: "polygon",
    points: [
      { x: 2 * size, y: size },
      { x: 4 * size, y: size },
      { x: 4 * size, y: 3 * size },
      { x: 2 * size, y: 3 * size },
    ],
  };
  return AutoMovieEngineSweep.rigSweep({
    sweep: {
      correspondence: "parameter",
      spine: {
        points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
        normal: { x: 0, y: 0, z: 1 },
      },
      stations: [{ at: 0, section }, { at: 1, section }],
    },
    preserveVolume: false,
  });
}

describe("AutoMovieEngineSweep.rigSweep parameter samples", () => {
  const cell: readonly [number, number, number, number] = [0.2, 0.2, 0.1, 0.1];

  test("writes representable subnormal samples and leaves the destination intact on refusal", () => {
    const admitted: IAutoMovieSweepRig = parameterRig(1);
    const write = admitted.sample(0.5, 0.125, cell);
    admitted.seal();
    admitted.girth((): number => Number.MIN_VALUE);
    const output: Float64Array = new Float64Array(3);
    write(output, 0);
    // Both chart coordinates stay positive after multiplication by MIN_VALUE.
    assert.ok(output[0]! > 0 && output[2]! > 0);
    assert.equal(output[1], 0.5);

    const tiny: IAutoMovieSweepRig = parameterRig(0.1);
    const refused = tiny.sample(0.5, 0.125, cell);
    tiny.seal();
    tiny.girth((): number => Number.MIN_VALUE);
    const before: Float64Array = new Float64Array(6).fill(7);
    assert.throws(() => refused(before, 2), /scaled parameter sweep sample is not representable/);
    assert.deepEqual(before, new Float64Array(6).fill(7));
  });

  test("keeps the prior scales and probes when a new girth overflows", () => {
    const rig: IAutoMovieSweepRig = parameterRig(1);
    rig.probe(0.5, 0.125, cell);
    rig.seal();
    const scales: Float64Array = rig.scales.slice();
    const probes: Float64Array = rig.probes.slice();
    assert.throws(
      () => rig.girth((): number => Number.MAX_VALUE),
      /scaled parameter sweep sample is not representable/,
    );
    assert.deepEqual(rig.scales, scales);
    assert.deepEqual(rig.probes, probes);
    rig.pose(null);
    assert.deepEqual(rig.scales, scales);
    assert.deepEqual(rig.probes, probes);
  });

  test("refuses a sample whose cell-weight ratio underflows", () => {
    assert.throws(
      () => parameterRig(1).sample(0.5, 0.125, [Number.MIN_VALUE, Number.MAX_VALUE, 0, 0]),
      /parameter sweep cell weight is not representable/,
    );
  });
});

describe("AutoMovieEngineSweep.solveSubdivisionLimit", () => {
  const stencil: IAutoMovieSubdivisionStencil = {
    count: 2,
    offsets: new Int32Array([0, 2, 4]),
    indices: new Int32Array([0, 1, 0, 1]),
    weights: new Float64Array([0.50025, 0.49975, 0.49975, 0.50025]),
  };
  const authored: number[] = [1, 2, -3, -1, -2, 3];

  test("returns the finite iteration result and its residual on a stiff stencil", () => {
    const targets: Float64Array = Float64Array.from(authored);
    const positions: Float64Array = new Float64Array(6);
    const residual: number = AutoMovieEngineSweep.solveSubdivisionLimit({
      stencil, targets, positions,
      free: new Uint8Array([1, 1]),
      scratch: new Float64Array(6),
    });
    // The antisymmetric targets have eigenvalue 0.0005. The initial target
    // and 2000 corrections sum a geometric series along that eigenvector.
    const remaining: number = (1 - 0.0005) ** 2001;
    const factor: number = (1 - remaining) / 0.0005;
    positions.forEach((value: number, index: number): void => {
      assert.ok(Math.abs(value - factor * authored[index]!) <= 1e-7);
    });
    assert.ok(Math.abs(residual - remaining * Math.sqrt(14)) <= 1e-10);
    assert.deepEqual([...targets], authored);
  });

  test("keeps identity and pinned controls with zero free residual", () => {
    const identity: IAutoMovieSubdivisionStencil = {
      count: 2,
      offsets: new Int32Array([0, 1, 2]),
      indices: new Int32Array([0, 1]),
      weights: new Float64Array([1, 1]),
    };
    for (const [operator, free] of [[identity, [1, 1]], [stencil, [0, 0]]] as const) {
      const positions: Float64Array = new Float64Array(6);
      assert.equal(AutoMovieEngineSweep.solveSubdivisionLimit({
        stencil: operator, positions,
        targets: Float64Array.from(authored),
        free: Uint8Array.from(free),
        scratch: new Float64Array(6),
      }), 0);
      assert.deepEqual([...positions], authored);
    }
  });
});

type Cell = [number, number, number, number];

function admit(registry: IAutoMovieSurfaceRegistry, key: string, cell: Cell): number {
  return registry.admit({
    key,
    point: { sweep: "tube", u: 0.25, v: 0.125, cell },
    writer: (): never => { throw new Error("expected the resolved sweep writer"); },
    sweep: null,
    curve: null,
  });
}

describe("AutoMovieEngineSweep.registerSurfaceVertices", () => {
  function registryFor(cells: Cell[]): IAutoMovieSurfaceRegistry {
    const rig: IAutoMovieSweepRig = {
      ...parameterRig(1),
      sample(u: number, v: number, cell: Readonly<Cell>) {
        cells.push([...cell]);
        return (out: Float64Array, at: number): void => {
          out.set([u, v, cell[0]], at);
        };
      },
    };
    return AutoMovieEngineSweep.registerSurfaceVertices((name: string): IAutoMovieSweepRig => {
      assert.equal(name, "tube");
      return rig;
    });
  }

  test("resolves the finest reach regardless of order and binds the writer once", () => {
    const first: Cell = [Infinity, 0.25, 0.25, Infinity];
    const second: Cell = [0.125, Infinity, Infinity, 0.0625];
    const expected: Cell = [0.125, 0.25, 0.25, 0.0625];
    for (const order of [[first, second], [second, first]]) {
      const cells: Cell[] = [];
      const registry: IAutoMovieSurfaceRegistry = registryFor(cells);
      let bindings: number = 0;
      registry.bindSweep("shared", (sample: IAutoMovieSurfaceRegistry.ISweep | null): void => {
        assert.ok(sample);
        assert.deepEqual(sample.cell, expected);
        const output: Float64Array = new Float64Array(3);
        sample.write(output, 0);
        assert.deepEqual([...output], [0.25, 0.125, 0.125]);
        bindings++;
      });
      for (const cell of order) assert.equal(admit(registry, "shared", cell), 0);
      assert.equal(bindings, 0);
      registry.finalize();
      assert.equal(bindings, 1);
      assert.deepEqual(cells, [expected]);
      const output: Float64Array = new Float64Array(3);
      registry.writers[0]!(output);
      assert.deepEqual([...output], [0.25, 0.125, 0.125]);
      assert.throws(() => registry.bindSweep("late", () => {}), /already finalized/);
      assert.throws(() => registry.reserve("late"), /already finalized/);
      assert.throws(() => registry.finalize(), /already finalized/);
    }
  });

  test("mirrors a missing side, zeros an unreached axis and binds absent identities to null", () => {
    for (const reach of [0.25, Infinity]) {
      const cells: Cell[] = [];
      const registry: IAutoMovieSurfaceRegistry = registryFor(cells);
      admit(registry, "one", [Infinity, reach, Infinity, Infinity]);
      const absent: (IAutoMovieSurfaceRegistry.ISweep | null)[] = [];
      registry.bindSweep("observation", (sample): void => { absent.push(sample); });
      registry.finalize();
      const expected: number = reach === Infinity ? 0 : reach;
      assert.deepEqual(cells, [[expected, expected, 0, 0]]);
      assert.deepEqual(absent, [null]);
      assert.equal(registry.count(), 1);
    }
  });

  test("keeps a failed binding terminal", () => {
    const registry: IAutoMovieSurfaceRegistry = registryFor([]);
    const failure: Error = new Error("binding failure");
    let calls: number = 0;
    registry.bindSweep("absent", (): never => {
      calls++;
      throw failure;
    });
    assert.throws(() => registry.finalize(), (error: unknown): boolean => error === failure);
    assert.throws(() => registry.finalize(), /already finalized/);
    assert.equal(calls, 1);
  });
});

describe("AutoMovieEngineSweep.interpolateMonotone", () => {
  test("interpolates the cubic Hermite of its slopes without overshoot and holds its ends", () => {
    const curve = AutoMovieEngineSweep.interpolateMonotone({ knots: [0, 1, 2, 3], values: [0, 1, 3, 3] });
    // On [1, 2] the values 1 and 3 with slopes 1.5 and 0 give, at the midpoint,
    // 1 / 2 + 1.5 / 8 + 3 / 2 = 2.1875.
    assert.ok(Math.abs(curve(1.5) - 2.1875) <= 1e-12);
    assert.deepEqual([curve(-2), curve(7)], [0, 3]);
    const hill = AutoMovieEngineSweep.interpolateMonotone({ knots: [0, 1, 2], values: [0, 1, 0] });
    for (let k: number = 0; k < 200; ++k) {
      const value: number = hill(k / 100);
      assert.ok(value >= 0 && value <= 1, `hill at ${k / 100}: ${value}`);
    }
    const line = AutoMovieEngineSweep.interpolateMonotone({ knots: [0, 2, 3], values: [0, 2, 3] });
    for (const x of [0.5, 1, 1.5, 2.5]) assert.ok(Math.abs(line(x) - x) <= 1e-12);
  });

  test("repeats a periodic curve and keeps a single knot constant", () => {
    const loop = AutoMovieEngineSweep.interpolateMonotone({ knots: [0, 1, 2], values: [0, 1, 2], period: 3 });
    for (const x of [0.25, 1.5, 2.5]) {
      assert.ok(Math.abs(loop(x + 3) - loop(x)) <= 1e-12);
      assert.ok(Math.abs(loop(x - 6) - loop(x)) <= 1e-12);
    }
    assert.equal(AutoMovieEngineSweep.interpolateMonotone({ knots: [1], values: [4] })(9), 4);
  });

  test("refuses no knot, a missing value, a repeated knot and a knot at the period", () => {
    for (const [props, message] of [
      [{ knots: [], values: [] }, /needs at least one knot/],
      [{ knots: [0, 1], values: [0] }, /needs one value per knot/],
      [{ knots: [0, 0], values: [0, 1] }, /knot 1 does not increase/],
      [{ knots: [0, 3], values: [0, 1], period: 3 }, /periodic knots must lie in \[0, period\)/],
    ] as const)
      assert.throws(() => AutoMovieEngineSweep.interpolateMonotone(props), message);
  });
});

describe("AutoMovieEngineSweep.interpolateSpline", () => {
  test("equals the natural cubic spline where no segment overshoots and holds its ends", () => {
    const knots: number[] = [0, 1, 3, 4];
    const values: number[] = [0, 2, 1, 3];
    const curve = AutoMovieEngineSweep.interpolateSpline({ knots, values });
    const natural = NaturalSpline.create(knots, values);
    for (let k: number = 0; k < 400; ++k) {
      const x: number = (4 * k) / 400 + 0.005;
      assert.ok(Math.abs(curve(x) - NaturalSpline.evaluate(natural, x)) <= 1e-12, `at ${x}`);
    }
    assert.deepEqual([curve(-1), curve(9)], [0, 3]);
  });

  test("tightens a step that overshoots as a cubic back near its knots' range", () => {
    const knots: number[] = [0, 1, 2, 3, 4];
    const values: number[] = [0, 0, 1, 1, 1];
    // Every interior sixteenth of a segment within 0.1 of its own knots' range.
    const inside = (f: (x: number) => number): boolean =>
      [0, 1, 2, 3].every((k: number): boolean =>
        Array.from({ length: 15 }, (_, j: number) => k + (j + 1) / 16).every((x: number): boolean => {
          const low: number = Math.min(values[k]!, values[k + 1]!) - 0.1 - 1e-12;
          const high: number = Math.max(values[k]!, values[k + 1]!) + 0.1 + 1e-12;
          return f(x) >= low && f(x) <= high;
        }),
      );
    const cubic = NaturalSpline.create(knots, values);
    assert.equal(inside((x: number): number => NaturalSpline.evaluate(cubic, x)), false);
    const tense = AutoMovieEngineSweep.interpolateSpline({ knots, values });
    knots.forEach((x: number, i: number): void => assert.ok(Math.abs(tense(x) - values[i]!) <= 1e-12));
    assert.equal(inside(tense), true);
  });

  test("repeats a periodic spline, keeps one knot constant and draws two as a segment", () => {
    const wave = AutoMovieEngineSweep.interpolateSpline({ knots: [0, 1, 2, 3], values: [0, 1, 0, -1], period: 4 });
    [0, 1, 0, -1].forEach((value: number, x: number): void => assert.ok(Math.abs(wave(x) - value) <= 1e-12));
    for (const x of [0.3, 1.7, 2.9]) {
      assert.ok(Math.abs(wave(x + 4) - wave(x)) <= 1e-12);
      assert.ok(Math.abs(wave(x - 8) - wave(x)) <= 1e-12);
    }
    const single = AutoMovieEngineSweep.interpolateSpline({ knots: [2], values: [5] });
    assert.deepEqual([single(-3), single(9)], [5, 5]);
    assert.ok(Math.abs(AutoMovieEngineSweep.interpolateSpline({ knots: [0, 2], values: [1, 3] })(0.5) - 1.5) <= 1e-12);
  });

  test("refuses no knot, a missing value, a repeated knot and a knot at the period", () => {
    for (const [props, message] of [
      [{ knots: [], values: [] }, /needs at least one knot/],
      [{ knots: [0, 1], values: [0] }, /needs one value per knot/],
      [{ knots: [0, 0], values: [0, 1] }, /knot 1 does not increase/],
      [{ knots: [0, 4], values: [0, 1], period: 4 }, /periodic knots must lie in \[0, period\)/],
    ] as const)
      assert.throws(() => AutoMovieEngineSweep.interpolateSpline(props), message);
  });
});

describe("AutoMovieEngineSweep.meshSweep", () => {
  /* A 2 m square section in metres. */
  const square = [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }];

  function sweep(
    section: readonly { x: number; y: number }[],
    points: { x: number; y: number; z: number }[],
    normal: { x: number; y: number; z: number },
  ) {
    return AutoMovieEngineSweep.meshSweep({
      sweep: {
        spine: { points, normal },
        stations: [{ at: 0, section: { type: "polygon", points: [...section] } }],
        correspondence: "parameter",
      },
      shading: "smooth",
    });
  }

  test("encloses the section times the spine length and rebuilds a bent sweep identically", () => {
    const vertical = sweep(square, [{ x: 0, y: 0, z: 0 }, { x: 0, y: 2, z: 0 }], { x: 1, y: 0, z: 0 });
    assert.ok(Math.abs(Geometry.inspectMeshTopology(vertical).volume - 8) <= 1e-12);
    const small = square.map(({ x, y }) => ({ x: x * 0.1, y: y * 0.1 }));
    const bend = [{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 2, y: 2, z: 0 }];
    const bent = sweep(small, bend, { x: 0, y: 0, z: 1 });
    assert.ok(bent.indices!.length > 0);
    assert.deepEqual(sweep(small, bend, { x: 0, y: 0, z: 1 }), bent);
  });

  test("emits one metric UV pair per vertex whose v runs the spine length", () => {
    const unit = square.map(({ x, y }) => ({ x: x / 2, y: y / 2 }));
    const loft = sweep(unit, [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 3 }], { x: 1, y: 0, z: 0 });
    assert.equal(loft.uvs!.length, (loft.positions.length / 3) * 2);
    // v is metres along a 3 m spine, not a normalized 1.
    const v: number[] = loft.uvs!.filter((_: number, i: number): boolean => i % 2 === 1);
    assert.ok(Math.abs(Math.max(...v) - 3) <= 1e-9);
  });

  test("refuses a spine of one point and one of coincident points", () => {
    const origin = { x: 0, y: 0, z: 0 };
    const up = { x: 0, y: 0, z: 1 };
    assert.throws(() => sweep(square, [origin], up), /sweep spine needs at least two points/);
    assert.throws(() => sweep(square, [origin, { ...origin }], up), /sweep spine points 0 and 1 coincide/);
  });
});
