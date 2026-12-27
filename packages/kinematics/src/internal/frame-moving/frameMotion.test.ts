import type { IAutoMovieResolvedFrameFixed } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { playBlow } from "../test/trial/playBlow";
import { frameMotion } from "./frameMotion";
import { readPose } from "./readPose";

test("a solved body moves its current frame but leaves an earlier frame and the other body on their curves", () => {
  playBlow({ short: 0.25, leaves: [1, 0, 0] }, (timed, pieces) => {
    const hand: IAutoMovieResolvedFrameFixed = { type: "fixed", body: 0, link: 0, site: -1, transform: TRIAL_ORIGIN };
    const block = { ...hand, body: 1 };
    const pose = acceptStaged(readPose({
      passes: timed.passes, staging: timed.staging, pieces, bodies: [0], second: 2, side: "left",
    }));
    const root = { ...TRIAL_ORIGIN, position: { x: 1, y: -0.2, z: 0 } };
    const solved = { bodies: [{ ...pose.bodies[0]!, root, velocity: null, rates: null }] };
    const moment = timed.schedule.seconds.indexOf(1);
    assert.ok(moment >= 0);
    const found = acceptStaged(frameMotion(timed, pieces, [hand, block, {
      type: "derived", rule: { type: "held", at: atMoment("hit"), frame: onBody("hand") },
      of: [hand], statements: new Int32Array(), bodies: new Int32Array(), moment,
    }], 2, "left", undefined, solved));
    assert.deepEqual(found.map(({ at }) => at.position), [root.position, { x: 1, y: 0, z: 0 }, { x: 0, y: -0.25, z: 0 }]);
    assert.equal(found[0]!.velocity, null);
    assert.equal(found[1]!.velocity!.linear.x, 1);
    const original = acceptStaged(frameMotion(timed, pieces, [hand], 2, "left"));
    assert.equal(original[0]!.at.position.y, -0.25);
  });
});
