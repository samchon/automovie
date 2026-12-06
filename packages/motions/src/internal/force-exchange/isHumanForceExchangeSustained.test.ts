import type { IAutoMovieHumanForceSite, IAutoMovieMotionHumanForce } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { isHumanForceExchangeSustained } from "./isHumanForceExchangeSustained";

describe("isHumanForceExchangeSustained", () => {
  test("accepts a sustained force and rejects an impulse", () => {
    const at: IAutoMovieHumanForceSite = { type: "region", region: "wristRight" };
    const sustained: IAutoMovieMotionHumanForce = { kind: "sustained", subject: "b", at, start: 0, end: 1, force: { type: "constant", value: { x: 0, y: 0, z: 50 } } };
    const impulse: IAutoMovieMotionHumanForce = { kind: "impulse", subject: "b", at, time: 0.5, impulse: { x: 0, y: 0, z: 8 } };
    assert.equal(isHumanForceExchangeSustained(sustained), true);
    assert.equal(isHumanForceExchangeSustained(impulse), false);
  });
});
