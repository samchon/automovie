import type { IAutoMovieChannel } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IPreparedTrack } from "./IPreparedTrack";
import { sampleTrack } from "./sampleTrack";

describe("sampleTrack", () => {
  test("reads at its clock's segment, or segment zero without a clock", () => {
    const calls: [number, number][] = [];
    const channel: IAutoMovieChannel = { kind: "node", node: "hip", path: "rotation" };
    const track = (clock: number): IPreparedTrack => ({
      channel,
      start: 0,
      clock,
      read: (time: number, segment: number): number[] => {
        calls.push([time, segment]);
        return [time, segment];
      },
    });
    const clocked = sampleTrack(track(1), 0.5, [4, 7]);
    const free = sampleTrack(track(-1), 0.25, [4, 7]);
    assert.deepEqual(calls, [[0.5, 7], [0.25, 0]]);
    assert.deepEqual(clocked, { channel, value: [0.5, 7] });
    assert.deepEqual(free.value, [0.25, 0]);
    assert.notStrictEqual(clocked.channel, channel);
  });
});
