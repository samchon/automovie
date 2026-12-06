import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { filterRoomToneBand } from "./filterRoomToneBand";
import type { IRoomToneBand } from "./IRoomToneBand";

const BAND: IRoomToneBand = { gain: 1, b0: 0.25, a1: -0.5, a2: 0.125 };

describe("filterRoomToneBand", (): void => {
  test("an impulse leaves the two cascaded sections' closed-form response", (): void => {
    const state: Float64Array = new Float64Array(8);
    const out: number[] = [1, 0, 0].map((x: number): number =>
      filterRoomToneBand(BAND, state, 0, x),
    );
    // One section: h0 = b0, h1 = −a1 b0, h2 = −b0 − a1 h1 − a2 h0.
    const h: number[] = [0.25, 0.125];
    h.push(-0.25 + 0.5 * h[1]! - 0.125 * h[0]!);
    // Two in cascade: g = h * h.
    assert.deepEqual(out, [h[0]! * h[0]!, 2 * h[0]! * h[1]!, 2 * h[0]! * h[2]! + h[1]! * h[1]!]);
  });

  test("advances only the eight history values at its offset", (): void => {
    const state: Float64Array = new Float64Array(24);
    filterRoomToneBand(BAND, state, 8, 1);
    assert.deepEqual([...state.subarray(0, 8)], [0, 0, 0, 0, 0, 0, 0, 0]);
    assert.deepEqual([...state.subarray(16)], [0, 0, 0, 0, 0, 0, 0, 0]);
    // [x1, x2, y1, y2] of stage one, then of stage two.
    assert.deepEqual([...state.subarray(8, 16)], [1, 0, 0.25, 0, 0.25, 0, 0.0625, 0]);
  });

  test("two histories over one band run independently", (): void => {
    const a: Float64Array = new Float64Array(8);
    const b: Float64Array = new Float64Array(8);
    const lone: number[] = [1, -1, 0.5].map((x) => filterRoomToneBand(BAND, a, 0, x));
    const c: Float64Array = new Float64Array(8);
    const interleaved: number[] = [1, -1, 0.5].map((x) => {
      filterRoomToneBand(BAND, b, 0, 7);
      return filterRoomToneBand(BAND, c, 0, x);
    });
    assert.deepEqual(interleaved, lone);
  });
});
