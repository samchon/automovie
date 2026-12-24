import type { IAutoMovieArticulatedRig, IAutoMovieJointCoupling, IAutoMovieJointInterlock } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { modelCouplings } from "./modelCouplings";
import { modelTree } from "./modelTree";

const place = { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };

function read(coupling?: IAutoMovieJointCoupling, interlock?: IAutoMovieJointInterlock): {
  couplings: ReturnType<typeof modelCouplings>; report: readonly IRigFinding[];
} {
  const slide = (bone: string, own: object): IAutoMovieArticulatedRig.IBone => ({
    bone, parent: "case", rest: place,
    joint: { type: "prismatic", axis: { x: 1, y: 0, z: 0 }, limit: { type: "range", min: 0, max: 1 }, ...own },
  });
  const source: Pick<IModelSource, "affordances" | "entity" | "joints"> = {
    affordances: [],
    joints: ["key", "bolt"].map((id) => ({ id, kind: "slider", parent: null, rest: place, parts: [], axes: [
      { channel: "travel", direction: { x: 1, y: 0, z: 0 }, unit: "m", range: [0, 1] },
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
  return { couplings: modelCouplings(source, modelTree(source), report), report };
}

describe("The couplings of a model", (): void => {
  test("a ratio keeps the follower at the ratio times the leader plus the offset", (): void => {
    const { couplings, report } = read({ type: "ratio", leader: "key", ratio: -0.4, offset: 0.7 });
    const [row] = couplings;
    assert.ok(row?.type === "sum");
    for (const leader of [0, 0.3, 1]) {
      const follower: number = -0.4 * leader + 0.7;
      const sum: number = row.terms.reduce((all, term) => all + term.factor * (term.coordinate.of === "key" ? leader : follower), 0);
      assert.ok(Math.abs(sum - 0.7) < 1e-15);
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

  test("a rod and a ratio of 0 are refused by name", (): void => {
    for (const law of [
      { type: "crankSlider", leader: "key", crank: 0.1, rod: 0.4 },
      { type: "ratio", leader: "key", ratio: 0 },
    ] as const) {
      const { couplings, report } = read(law);
      assert.deepEqual(couplings, []);
      assert.deepEqual(report.map(({ kind, severity, value }) => [kind, severity, value]), [["unsupported", "error", "bolt"]]);
    }
  });
});
