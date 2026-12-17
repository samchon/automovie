import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { IKneelFootKey } from "./IKneelFootKey";
import { prepareKneelTrailingFoot } from "./prepareKneelTrailingFoot";

describe("prepareKneelTrailingFoot", () => {
  const forward: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
  const flat = (z: number): IKneelFootKey => ({
    at: { x: 0.1, y: 0, z },
    heading: 0,
    pitch: 0,
    toes: 0,
    planted: true,
  });

  test("keeps a flat foot whose ankle stays within its dorsiflexion range", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const trail = prepareKneelTrailingFoot(body, "left");
    // The hip stands over the foot, the leg near straight.
    const foot: IKneelFootKey = flat(0);
    assert.equal(trail({ x: 0.1, y: 0.8, z: 0 }, foot, forward), foot);
  });

  test("raises the heel of a foot left behind by the least rise, the toes' joint kept on its floor point", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const trail = prepareKneelTrailingFoot(body, "left");
    const hip: IAutoMovieVector3 = { x: 0.1, y: 0.55, z: 0.3 };
    const foot: IKneelFootKey = flat(-0.2);
    const raised: IKneelFootKey | null = trail(hip, foot, forward);
    assert.ok(raised);
    assert.ok(raised.pitch < 0, `${raised.pitch}`);
    const rise: number = -raised.pitch;
    // Below the toes' 80 degree range they extend by the rise and the joint
    // stays on the floor.
    assert.ok(rise < 80);
    assert.deepEqual(raised, { ...foot, pitch: -rise, toes: rise });
    // The rise brings the ankle into its range: read again, it stands.
    assert.equal(trail(hip, raised, forward), raised);
    // And it is the least: a hundredth of a degree less is raised again.
    const short: IKneelFootKey = { ...raised, pitch: -(rise - 0.01), toes: rise - 0.01 };
    const corrected: IKneelFootKey | null = trail(hip, short, forward);
    assert.ok(corrected);
    assert.notEqual(corrected, short);
  });

  test("does not use a fictitious knee beyond the leg's full length", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const trail = prepareKneelTrailingFoot(body, "left");
    assert.equal(trail({ x: 0.1, y: 0.55, z: 0 }, flat(-3), forward), null);
  });
});
