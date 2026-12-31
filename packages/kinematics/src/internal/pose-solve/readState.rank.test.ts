import assert from "node:assert/strict";
import { test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { supportRig } from "../test/support/supportRig";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { meetAt } from "../test/trial/meetAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { wishFrame } from "../test/wishFrame";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

test("each rank is read once and the first matching bucket receives every wish", () => {
  for (const n of [32, 64]) {
    const stated = stateBodies({
      bodies: [{ rig: drawChain("arm", [{ length: 1 }]), fixed: true }],
      statements: Array.from({ length: n }, (_, i) => wishFrame({
        id: `mark${i}`, of: onBody("arm", "tip"), rank: i, hold: { y: 1 },
      })),
    });
    const problem = stateProblem(askPose(stated));
    const first = problem.ranks.findIndex(({ phase }) => phase === 1);
    let reads = 0;
    const ranks = [...problem.ranks, problem.ranks[first]!].map(({ phase, rank }) => ({
      phase, get rank() { ++reads; return rank; },
    }));
    const state = readState({ ...problem, ranks }, stated.pose);
    assert.equal(reads, ranks.length);
    assert.equal(state.rows[first]!.length, 1);
    assert.equal(state.rows.at(-1)!.length, 0);
    assert.equal(state.rows.flat().length, n);
  }
});

test("paired patch contacts prefer level faces after all stated bounds", () => {
  const tilt = { type: "bounded", least: -8, most: 8 } as const;
  const rows = (same: boolean, open: boolean, both = false) => {
    const base = supportRig();
    const sites = ["leftSole", "rightSole"];
    if (both) sites.push("leftToe", "rightToe");
    const sole = base.sites!.find(({ id }) => id === "leftSole")!;
    const rig = both ? {
      ...base,
      sites: base.sites!.map((site) =>
        site.id.endsWith("Toe") ? { ...site, surface: sole.surface } : site),
    } : base;
    const stated = stateBodies({
      bodies: [{ rig, place: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } }],
      instants: { start: 0, release: 0.5, last: 1 },
      statements: sites.map((site, i) =>
        meetAt(
          site,
          spanOf(atMoment("start"), atMoment(!same && i ? "release" : "last")),
          offsetFrom({ type: "world" }, { x: i % 2 ? -0.125 : 0.125, y: 0, z: i >= 2 ? 0.2 : 0 }),
          onBody("pair", site),
          { hold: { turnX: tilt, turnZ: tilt, ...(open && i ? { x: { type: "open" as const } } : {}) } },
        )),
    });
    const problem = stateProblem(askPose(stated));
    const state = readState(problem, stated.pose);
    const parts = state.rows.flatMap((group, i) =>
      problem.ranks[i]!.phase === 2 && problem.ranks[i]!.rank === 2 ? group.map(({ part }) => part) : []);
    assert.equal(state.rows.flat().filter(({ part, statement }) => statement >= 0 && part === "turnX").length, both ? 4 : 2);
    return parts;
  };
  const paired = rows(true, false);
  assert.deepEqual(paired, ["turnX", "turnZ", "turnX", "turnZ"]);
  assert.deepEqual(rows(false, false), []);
  assert.deepEqual(rows(true, true), []);
  assert.deepEqual(rows(true, false, true), []);
  assert.deepEqual(rows(true, false), paired);
});
