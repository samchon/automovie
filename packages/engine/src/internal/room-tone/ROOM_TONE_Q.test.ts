import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ROOM_TONE_Q } from "./ROOM_TONE_Q";

describe("ROOM_TONE_Q", (): void => {
  test("gives a one-octave bandwidth: Q = √(2^N) / (2^N − 1) at N = 1 is √2", (): void => {
    // Cookbook: 1/Q = 2 sinh(ln2/2 · N); at N = 1 this is 2^½ − 2^−½ = 1/√2.
    assert.ok(Math.abs(ROOM_TONE_Q - Math.SQRT2) < 1e-15);
  });
});
