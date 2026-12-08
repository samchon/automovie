import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanForce,
  IAutoMovieMotionHumanForceSustainedInput,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepare as humanForcePrepare } from "./prepare";
import { prepareAt as humanForcePrepareAt } from "./prepareAt";

/**
 * `prepare` admits a saved force shape once without changing its film clock or
 * site: a region named as a string becomes a region site, a bone-local point a
 * bone site, and a bare rule a rule read at film seconds.
 *
 * Scenarios:
 *
 * 1. A saved sternum push parsed from JSON still applies five newtons in world X
 *    at the sternum region.
 * 2. A bare rule at a bone-local point is called at film second 2, once and only
 *    inside its interval, and keeps its point.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the saved region site, the bone-local site and the film-clock rule admission.
 * @evidence contracts/development/testing.md#behavioral-verification Admits a JSON-parsed sustained force and a counted bare rule and reads both through the prepared sustained reader.
 * @evidence contracts/development/testing.md#independent-expectations The saved push is the authored 5 N along X; the rule doubles film second 2 to 4 N, is never called outside [2, 3), and records exactly one call.
 */
describe("prepare", () => {
  test("admits a saved region push and a bone-local rule on the film clock", () => {
    const savedInput: IAutoMovieMotionHumanForce.IInput = JSON.parse(
      '{"kind":"sustained","subject":"ann","at":"sternum","start":2,"end":3,"force":{"x":5,"y":0,"z":0}}',
    );
    const saved: IAutoMovieMotionHumanForce = humanForcePrepare(savedInput);
    assert.equal(saved.kind, "sustained");
    assert.deepEqual(saved.at, { type: "region", region: "sternum" });
    if (saved.kind !== "sustained") return;
    assert.ok(vclose(humanForcePrepareAt(saved)(2.5), { x: 5, y: 0, z: 0 }, 1e-12));

    const times: number[] = [];
    const input: IAutoMovieMotionHumanForceSustainedInput = {
      kind: "sustained",
      subject: "ann",
      start: 2,
      end: 3,
      at: { bone: "chest", point: { x: 0.1, y: 0, z: 0 } },
      force: (seconds: number): IAutoMovieVector3 => {
        times.push(seconds);
        return { x: seconds * 2, y: 0, z: 0 };
      },
    };
    const rule: IAutoMovieMotionHumanForce = humanForcePrepare(input);
    assert.equal(rule.kind, "sustained");
    if (rule.kind !== "sustained") return;
    assert.equal(rule.at.type, "bone");
    if (rule.at.type === "bone") assert.ok(nclose(rule.at.point.x, 0.1, 1e-12));
    const read = humanForcePrepareAt(rule);
    assert.ok(vclose(read(1), { x: 0, y: 0, z: 0 }, 1e-12), "outside the interval");
    assert.ok(vclose(read(2), { x: 4, y: 0, z: 0 }, 1e-12), "at film second 2");
    assert.deepEqual(times, [2]);
  });
});
