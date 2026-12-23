import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { registerSurfaceVertices } from "./registerSurfaceVertices";
import type { IAutoMovieSurfaceRegistry } from "../../geometry/surface/IAutoMovieSurfaceRegistry";
import type { IAutoMovieSweepRig } from "../../geometry/sweep/IAutoMovieSweepRig";

type Cell = [number, number, number, number];

function admit(
  registry: IAutoMovieSurfaceRegistry,
  key: string,
  cell: Cell,
): number {
  return registry.admit({
    key,
    point: { sweep: "tube", u: 0.25, v: 0.125, cell },
    writer: (): never => {
      throw new Error("expected the resolved sweep writer");
    },
    sweep: null,
    curve: null,
  });
}

/** A registry over a stub sweep rig that records each resolved cell and writes u, v and the first reach. */
function registryFor(cells: Cell[]): IAutoMovieSurfaceRegistry {
  const rig: Pick<IAutoMovieSweepRig, "sample"> = {
    sample(u: number, v: number, cell: Readonly<Cell>) {
      cells.push([...cell]);
      return (out: Float64Array, at: number): void => {
        out.set([u, v, cell[0]], at);
      };
    },
  };
  return registerSurfaceVertices((name: string): IAutoMovieSweepRig => {
    assert.equal(name, "tube");
    return rig as IAutoMovieSweepRig;
  });
}

describe("registerSurfaceVertices", () => {
  test("resolves the finest reach regardless of order and binds the writer once", () => {
    const first: Cell = [Infinity, 0.25, 0.25, Infinity];
    const second: Cell = [0.125, Infinity, Infinity, 0.0625];
    const expected: Cell = [0.125, 0.25, 0.25, 0.0625];
    for (const order of [
      [first, second],
      [second, first],
    ]) {
      const cells: Cell[] = [];
      const registry: IAutoMovieSurfaceRegistry = registryFor(cells);
      let bindings: number = 0;
      registry.bindSweep(
        "shared",
        (sample: IAutoMovieSurfaceRegistry.ISweep | null): void => {
          assert.ok(sample);
          assert.deepEqual(sample.cell, expected);
          const output: Float64Array = new Float64Array(3);
          sample.write(output, 0);
          assert.deepEqual([...output], [0.25, 0.125, 0.125]);
          bindings++;
        },
      );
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
      registry.bindSweep("observation", (sample): void => {
        absent.push(sample);
      });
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
    assert.throws(
      () => registry.finalize(),
      (error: unknown): boolean => error === failure,
    );
    assert.throws(() => registry.finalize(), /already finalized/);
    assert.equal(calls, 1);
  });

  test("makes one writer per key and names an unknown key in its refusal", () => {
    const registry: IAutoMovieSurfaceRegistry = registryFor([]);
    let made: number = 0;
    const make = () => {
      made++;
      return (out: Float64Array, at: number): void => {
        out[at] = 5;
      };
    };
    assert.equal(registry.vertex("n|a", make), 0);
    assert.equal(registry.vertex("n|b", make), 1);
    assert.equal(registry.vertex("n|a", make), 0);
    assert.equal(made, 2);
    assert.equal(registry.existing("n|b", "ring r"), 1);
    assert.throws(
      () => registry.existing("n|c", "ring r"),
      /ring r names a point no patch made/,
    );
    const targets: Float64Array = new Float64Array(6);
    for (const write of registry.writers) write(targets);
    assert.deepEqual([...targets], [5, 0, 0, 5, 0, 0]);
  });
});
