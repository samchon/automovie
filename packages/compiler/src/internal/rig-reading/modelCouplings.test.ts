import type { IAutoMovieArticulatedRig, IAutoMovieJointCoupling, IAutoMovieJointInterlock } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { coupledJoints } from "./coupledJoints";
import { modelCouplings } from "./modelCouplings";
import { modelTree } from "./modelTree";

const place = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };

function read(
  coupling?: IAutoMovieJointCoupling, interlock?: IAutoMovieJointInterlock, held?: "key" | "bolt", statedRig: IModelSource["statedRig"] = null,
): {
  couplings: ReturnType<typeof modelCouplings>; coordinates: readonly (readonly [string, object | null])[]; report: readonly IRigFinding[];
} {
  const slide = (bone: string, own: object): IAutoMovieArticulatedRig.IBone => ({
    bone, parent: "case", rest: place,
    joint: { type: "prismatic", axis: { x: 1, y: 0, z: 0 }, limit: { type: "range", min: 0, max: 1 }, ...own },
  });
  const source: Pick<IModelSource, "affordances" | "entity" | "joints" | "statedRig"> = {
    statedRig,
    affordances: [],
    joints: ["key", "bolt"].map((id) => ({ id, kind: "slider", parent: null, rest: place, parts: [], axes: [
      { channel: "travel", direction: { x: 1, y: 0, z: 0 }, unit: "m", range: [0, id === held ? 0 : 1] },
    ] })),
    entity: {
      id: "lock", profile: null, bodies: [], sites: [], slots: [], effectors: [],
      rig: { id: "lock", bones: [
        { bone: "case", parent: null, rest: place, joint: { type: "fixed" } },
        slide("key", {}),
        slide("bolt", { ...(coupling && { coupling }), ...(interlock && { interlock }) }),
      ] },
    },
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
  test("a ratio keeps the follower at the ratio times the leader plus the offset", (): void => {
    const { couplings, report } = read({ type: "ratio", leader: "key", ratio: -0.4, offset: 0.7 });
    const [row] = couplings;
    assert.ok(row?.type === "sum");
    for (const leader of [0, 0.3, 1]) {
      const follower: number = -0.4 * leader + 0.7;
      const sum: number = row.terms.reduce((all, term) => all + term.factor * (term.coordinate.of === "key" ? leader : follower), 0);
      assert.ok(Math.abs(sum - 0.7) < 0.001);
    }
    assert.deepEqual(row.range, { least: 0.7, most: 0.7 });
    assert.deepEqual(report, []);
  });

  test("a measured follower keeps its rows and an interlock is a latch", (): void => {
    const points = [{ leader: 0, follower: 0 }, { leader: 1, follower: 0.2 }];
    assert.deepEqual(read({ type: "table", leader: "key", points }, { by: "key", free: { type: "range", min: 0.9, max: 1 } }).couplings, [
      { type: "table", id: "bolt#follows", leader: { of: "key" }, follower: { of: "bolt" }, rows: points },
      { type: "latch", id: "bolt#latch", locked: { of: "bolt" }, by: { of: "key" }, free: { least: 0.9, most: 1 } },
    ]);
  });

  test("a joint that is held at 0 still binds the one that it is coupled with", (): void => {
    const law: IAutoMovieJointCoupling = { type: "ratio", leader: "key", ratio: -0.4, offset: 0.7 };
    for (const held of ["key", "bolt"] as const) {
      const { couplings, coordinates, report } = read(law, { by: "key", free: { type: "range", min: 0.9, max: 1 } }, held);
      assert.deepEqual(couplings, read(law, { by: "key", free: { type: "range", min: 0.9, max: 1 } }).couplings);
      // Every coordinate that a coupling names is one of the rig, and the held one stands at 0.
      assert.deepEqual(new Map(coordinates).get(held), { least: 0, most: 0 });
      assert.deepEqual(coordinates.map(([id]) => id), ["key", "bolt"]);
      assert.deepEqual(report, []);
    }
    // Without a coupling it is no coordinate.
    assert.deepEqual(read(undefined, undefined, "key").coordinates.map(([id]) => id), ["bolt"]);
    // A coupling that the declaration states for its rig counts as well.
    const rows = [{ leader: 0, follower: 0 }, { leader: 1, follower: 1 }];
    const stated: IModelSource["statedRig"] = { couplings: [{ type: "table", id: "tie", leader: { of: "key" }, follower: { of: "bolt" }, rows }] };
    assert.deepEqual(read(undefined, undefined, "key", stated).coordinates.map(([id]) => id), ["key", "bolt"]);
  });

  test("a coupling with a joint that has no single coordinate is left out by name", (): void => {
    const { couplings, report } = read({ type: "ratio", leader: "case", ratio: 2 });
    assert.deepEqual(couplings, []);
    assert.deepEqual(report.map(({ kind, severity, value }) => [kind, severity, value]), [["unsupported", "error", "bolt"]]);
    assert.match(report[0]!.reason, /"case" has no single coordinate/);
  });

  test("a ratio of 0 holds the follower alone at its offset", (): void => {
    const { couplings, report } = read({ type: "ratio", leader: "key", ratio: 0, offset: 0.3 });
    assert.deepEqual(couplings, [{
      type: "sum", id: "bolt#follows", terms: [{ coordinate: { of: "bolt" }, factor: 1 }], range: { least: 0.3, most: 0.3 },
    }]);
    assert.deepEqual(report, []);
  });

  test("a rod keeps the lengths that the model states", (): void => {
    const { couplings, report } = read({ type: "crankSlider", leader: "key", crank: 0.1, rod: 0.4, dead: 30 });
    assert.deepEqual(couplings, [
      { type: "rod", id: "bolt#follows", leader: { of: "key" }, follower: { of: "bolt" }, crank: 0.1, rod: 0.4, dead: 30 },
    ]);
    assert.deepEqual(report, []);
  });

  test("a follower that cannot drive its leader is held by its coupling", (): void => {
    const points = [{ leader: 0, follower: 0 }, { leader: 1, follower: 0.2 }];
    const holdsOf = (law: IAutoMovieJointCoupling): unknown => {
      const [row] = read(law).couplings;
      return row !== undefined && "holds" in row ? row.holds : undefined;
    };
    for (const [reversible, bears] of [[false, true], [true, false], [undefined, false]] as const) {
      const way = reversible === undefined ? {} : { reversible };
      assert.equal(holdsOf({ type: "table", leader: "key", points, ...way }), bears ? true : undefined);
      assert.equal(holdsOf({ type: "crankSlider", leader: "key", crank: 0.1, rod: 0.4, ...way }), bears ? true : undefined);
      assert.deepEqual(holdsOf({ type: "ratio", leader: "key", ratio: 2, ...way }), bears ? { of: "bolt" } : undefined);
    }
    assert.equal(holdsOf({ type: "ratio", leader: "key", ratio: 0, reversible: false }), undefined);
  });
});
