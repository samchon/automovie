import { AutoMovieEngineSweep } from "@automovie/engine";
import type {
  IAutoMovieSubdivisionStencil,
  IAutoMovieSurfaceRegistry,
  IAutoMovieSweep,
  IAutoMovieSweepRig,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";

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
