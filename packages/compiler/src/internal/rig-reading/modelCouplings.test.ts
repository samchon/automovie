import type { IAutoMovieAffordance, IAutoMovieAffordanceCoupling } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { coupledJoints } from "./coupledJoints";
import { modelCouplings } from "./modelCouplings";
import { modelTree } from "./modelTree";

const place = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };

function read(
  follows?: IAutoMovieAffordanceCoupling, held?: "key" | "bolt", statedRig: IModelSource["statedRig"] = null,
): {
  couplings: ReturnType<typeof modelCouplings>; coordinates: readonly (readonly [string, object | null])[]; report: readonly IRigFinding[];
} {
  const slide = (id: string, own: Partial<IAutoMovieAffordance>): IAutoMovieAffordance =>
    ({ id, kind: "slider", frame: place, extent: null, ...own });
  const source: Pick<IModelSource, "affordances" | "entity" | "joints" | "statedRig"> = {
    statedRig,
    affordances: [slide("key", {}), slide("bolt", { ...(follows && { follows }) })],
    joints: ["key", "bolt"].map((id) => ({ id, kind: "slider", parent: null, rest: place, parts: [], axes: [
      { channel: "travel", direction: { x: 1, y: 0, z: 0 }, unit: "m", range: [0, id === held ? 0 : 1] },
    ] })),
    entity: null,
  };
  const report: IRigFinding[] = [];
  const tree = modelTree(source, coupledJoints(source));
  return {
    couplings: modelCouplings(source, tree, report),
    coordinates: tree.joints.flatMap(({ id, motion }) => motion.type === "axes" ? motion.axes.map(({ range }) => [id, range] as const) : []),
    report,
  };
}

describe("The couplings of a model", (): void => {
  test("a ratio keeps the follower at the ratio times the leader", (): void => {
    const { couplings, report } = read({ type: "ratio", id: "key", ratio: -0.4 });
    const [row] = couplings;
    assert.ok(row?.type === "sum");
    for (const leader of [0, 0.3, 1]) {
      const follower: number = -0.4 * leader;
      const sum: number = row.terms.reduce((all, term) => all + term.factor * (term.coordinate.of === "key" ? leader : follower), 0);
      assert.ok(Math.abs(sum) < 0.001);
    }
    assert.deepEqual(row.range, { least: 0, most: 0 });
    assert.deepEqual(report, []);
  });

  test("a measured follower keeps its rows", (): void => {
    const table = [{ leader: 0, follower: 0 }, { leader: 1, follower: 0.2 }];
    assert.deepEqual(read({ type: "table", id: "key", table }).couplings, [
      { type: "table", id: "bolt#follows", leader: { of: "key" }, follower: { of: "bolt" }, rows: table },
    ]);
  });

  test("a joint with several leaders keeps one sum with a term for each", (): void => {
    const table = [{ leader: 0, follower: 0 }, { leader: 1, follower: 0.2 }];
    const { couplings, report } = read({ type: "sum", terms: [{ type: "ratio", id: "key", ratio: 0.5 }, { type: "table", id: "key", table }] });
    assert.deepEqual(couplings, [{
      type: "sum", id: "bolt#follows", range: { least: 0, most: 0 },
      terms: [
        { coordinate: { of: "bolt" }, factor: 1 }, { coordinate: { of: "key" }, factor: -0.5 },
        { coordinate: { of: "key" }, factor: -1, table: { rows: [{ at: 0, value: 0 }, { at: 1, value: 0.2 }] } },
      ],
    }]);
    assert.deepEqual(report, []);
  });

  test("a term that another joint multiplies keeps it as the second coordinate", (): void => {
    const { couplings } = read({ type: "sum", terms: [{ type: "ratio", id: "key", ratio: 0.5, times: "key" }] });
    const [row] = couplings;
    assert.ok(row?.type === "sum");
    assert.deepEqual(row.terms[1], { coordinate: { of: "key" }, factor: -0.5, times: { of: "key" } });
  });

  test("a joint that is held at 0 still binds the one that it is coupled with", (): void => {
    const law: IAutoMovieAffordanceCoupling = { type: "ratio", id: "key", ratio: -0.4 };
    for (const held of ["key", "bolt"] as const) {
      const { couplings, coordinates, report } = read(law, held);
      assert.deepEqual(couplings, read(law).couplings);
      // Every coordinate that a coupling names is one of the rig, and the held one stands at 0.
      assert.deepEqual(new Map(coordinates).get(held), { least: 0, most: 0 });
      assert.deepEqual(coordinates.map(([id]) => id), ["key", "bolt"]);
      assert.deepEqual(report, []);
    }
    // Without a coupling it is no coordinate.
    assert.deepEqual(read(undefined, "key").coordinates.map(([id]) => id), ["bolt"]);
    // A coupling that the declaration states for its rig counts as well.
    const rows = [{ leader: 0, follower: 0 }, { leader: 1, follower: 1 }];
    const stated: IModelSource["statedRig"] = { couplings: [{ type: "table", id: "tie", leader: { of: "key" }, follower: { of: "bolt" }, rows }] };
    assert.deepEqual(read(undefined, "key", stated).coordinates.map(([id]) => id), ["key", "bolt"]);
  });

  test("a coupling with a joint that has no single coordinate is left out by name", (): void => {
    const { couplings, report } = read({ type: "ratio", id: "case", ratio: 2 });
    assert.deepEqual(couplings, []);
    assert.deepEqual(report.map(({ kind, severity, value }) => [kind, severity, value]), [["unsupported", "error", "bolt"]]);
    assert.match(report[0]!.reason, /"case" has no single coordinate/);
  });

  test("a ratio of 0 holds the follower alone", (): void => {
    const { couplings, report } = read({ type: "ratio", id: "key", ratio: 0 });
    assert.deepEqual(couplings, [{
      type: "sum", id: "bolt#follows", terms: [{ coordinate: { of: "bolt" }, factor: 1 }], range: { least: 0, most: 0 },
    }]);
    assert.deepEqual(report, []);
  });

  test("a follower that cannot drive its leader is held by its coupling", (): void => {
    const table = [{ leader: 0, follower: 0 }, { leader: 1, follower: 0.2 }];
    const holdsOf = (law: IAutoMovieAffordanceCoupling): unknown => {
      const [row] = read(law).couplings;
      return row !== undefined && "holds" in row ? row.holds : undefined;
    };
    for (const [reversible, bears] of [[false, true], [true, false], [undefined, false]] as const) {
      const way = reversible === undefined ? {} : { reversible };
      assert.equal(holdsOf({ type: "table", id: "key", table, ...way }), bears ? true : undefined);
      assert.deepEqual(holdsOf({ type: "ratio", id: "key", ratio: 2, ...way }), bears ? { of: "bolt" } : undefined);
    }
    assert.equal(holdsOf({ type: "ratio", id: "key", ratio: 0, reversible: false }), undefined);
  });
});
