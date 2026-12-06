import type { IAutoMovieHumanHandPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_HAND_POSTURE_FINGERS } from "./HUMAN_HAND_POSTURE_FINGERS";
import { humanHandPostureThumbRest } from "./humanHandPostureThumbRest";

const TOLERANCE: number = 1e-12;

describe("humanHandPostureThumbRest", () => {
  test("rests the thumb's joints at the fingers' mean share of their ranges", () => {
    // AAOS flexion ranges: finger MCP 80, finger PIP 90, thumb MCP 50, thumb IP 80 degrees.
    const mean = (v: readonly number[]): number => v.reduce((s: number, x: number): number => s + x, 0) / v.length;
    const rest: IAutoMovieHumanHandPosture.IThumbRestResult = humanHandPostureThumbRest();
    assert.ok(Math.abs(rest.mcp - (mean(HUMAN_HAND_POSTURE_FINGERS.proximal) / 80) * 50) <= TOLERANCE);
    assert.ok(Math.abs(rest.ip - (mean(HUMAN_HAND_POSTURE_FINGERS.pip) / 90) * 80) <= TOLERANCE);
  });
});
