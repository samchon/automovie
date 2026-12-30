import assert from "node:assert/strict";
import { test } from "vitest";

import { identity } from "../rigid-transforms/transform";
import { modelState } from "./modelState";
import { statedLaws } from "./statedLaws";

test("stated tables hold both endpoints within leader travel while inferred intervals stay strict", () => {
  const joints = ["lead", "tip"].map((id) => ({
    id, parent: null, kind: "slider" as const, rest: identity(), parts: [], axes: [{
      channel: "slide", direction: { x: 1, y: 0, z: 0 }, unit: "m" as const,
      range: [-3, 3] as const,
    }],
  }));
  const rows = [{ leader: -1, follower: -2 }, { leader: 1, follower: 2 }];
  const statedRig = { couplings: [{
    id: "cam", type: "table", leader: { of: "lead" }, follower: { of: "tip" }, rows,
  }] } as const;
  const stated = modelState({ joints, statedRig });
  const published = modelState({ joints, statedRig, laws: statedLaws(joints, statedRig) });
  const inferred = modelState({ joints, laws: [{
    id: "tip", reversible: true, terms: [{ type: "table", id: "lead", table: rows }],
  }] });
  for (const sign of [-1, 1]) {
    const drive = { lead: [3 * sign] };
    const reasons: string[] = [];
    const report = (_: unknown, reason: string): void => { reasons.push(reason); };
    assert.equal(stated(drive, report).tip![0], 2 * sign);
    assert.equal(published(drive, report).tip![0], 2 * sign);
    assert.deepEqual(reasons, []);
    assert.equal(published({ tip: [sign] }, report).lead![0], 0.5 * sign);
    assert.deepEqual(reasons, []);
    published({ tip: [3 * sign] }, report);
    assert.deepEqual(reasons.splice(0), ["No transmission interval on lead"]);
    stated({ lead: [4 * sign] }, report);
    assert.deepEqual(reasons.splice(0), ["Coordinate outside travel on lead.slide"]);
    inferred(drive, report);
    assert.deepEqual(reasons.splice(0), ["No transmission interval on lead"]);
    assert.equal(inferred({ tip: [3 * sign] }, report).lead![0], sign);
    assert.deepEqual(reasons, ["No transmission interval on lead"]);
  }
});
