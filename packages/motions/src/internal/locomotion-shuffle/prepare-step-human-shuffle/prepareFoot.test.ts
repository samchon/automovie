import { humanFixtureBody } from "../../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../../test/src/support/numeric/nclose";
import { vclose } from "../../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../test/src/support/unit";

import type { IHumanShuffle } from "../IHumanShuffle";
import { prepareFoot } from "./prepareFoot";

describe("prepareFoot", () => {
  test("translates non-pivot steps, mirrors lead-swapping landings, and drops airborne first steps to the bearing ankle height", async () => {
    const body = await humanFixtureBody("m-average");
    const ctx = motionActionContext(body, {});
    const leftEntry = {
      ...ctx.entry.feet.left,
      ankle: { x: 0.12, y: 0.22, z: 0.15 },
    };
    const rightEntry = {
      ...ctx.entry.feet.right,
      ankle: { x: -0.12, y: 0.08, z: -0.05 },
    };
    const shuffle: IHumanShuffle = {
      entry: { left: leftEntry, right: rightEntry },
      yaw: 0,
      count: 2,
      travel: { x: 0, y: 0, z: 0.3 },
      turn: 0,
      swap: true,
      airborne: "left",
      bearing: true,
      first: "left",
      drag: false,
      clearance: 0.03,
      lift: 0,
      land: 0.3,
      span: 0.5,
      end: 1.2,
    };

    const landLeft = prepareFoot(body, shuffle, "left");
    const firstLanding = landLeft(
      leftEntry,
      rightEntry,
      { x: 0, y: 0.08, z: 0.05 },
      false,
      0,
    );
    assert.ok(nclose(firstLanding.ankle.y, 0.08, 1e-12));
    assert.ok(nclose(firstLanding.ankle.z, 0.45, 1e-12));

    // Mirrored across the +Z sagittal plane at x = 0 flips rightEntry's x = -0.12 to +0.12 and keeps z = -0.05, then adds +0.3 z => +0.25.
    const swappedLanding = landLeft(
      firstLanding,
      rightEntry,
      { x: 0, y: 0.08, z: 0.05 },
      true,
      1,
    );
    assert.ok(vclose(swappedLanding.ankle, { x: 0.12, y: 0.08, z: 0.25 }, 1e-9));
  });
});
