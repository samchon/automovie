import type { IAutoMovieMotionHumanPerformance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanDisplayInstants } from "./prepareHumanDisplayInstants";

describe("prepareHumanDisplayInstants", () => {
  // A live reader over a two-second span that counts its reads.
  function live(): {
    reader: IAutoMovieMotionHumanPerformance.IDisplayReader;
    reads: number[];
  } {
    const reads: number[] = [];
    const contacts: readonly IAutoMovieMotionHumanPerformance.IPlacedContact[] = [];
    const reader: IAutoMovieMotionHumanPerformance.IDisplayReader = Object.assign(
      (requestedTime: number): IAutoMovieMotionHumanPerformance.IDisplayBatch => {
        reads.push(requestedTime);
        return {
          requestedTime,
          time: Math.min(2, Math.max(0, requestedTime)),
          people: [],
          props: [],
        };
      },
      { contacts },
    );
    return { reader, reads };
  }

  test("reads each distinct instant once at preparation and never during playback", () => {
    const { reader, reads } = live();
    const instants: readonly number[] = [0.5, 0, 1 / 24, 0.5, 2.5];
    const prepared: IAutoMovieMotionHumanPerformance.IDisplayReader =
      prepareHumanDisplayInstants(reader, instants);
    assert.deepEqual(reads, [0, 1 / 24, 0.5, 2.5]);
    reads.length = 0;
    const order: readonly number[] = [2.5, 0.5, 0, 1 / 24, 0.5, 0, 2.5, 1 / 24];
    const first: IAutoMovieMotionHumanPerformance.IDisplayBatch[] = order.map(
      (time: number): IAutoMovieMotionHumanPerformance.IDisplayBatch => prepared(time),
    );
    const again: IAutoMovieMotionHumanPerformance.IDisplayBatch[] = [...order]
      .reverse()
      .map((time: number): IAutoMovieMotionHumanPerformance.IDisplayBatch => prepared(time));
    assert.deepEqual(reads, []);
    // Each prepared row equals the live read at its instant, the clamp included.
    for (const [index, time] of order.entries()) {
      assert.deepEqual(first[index], live().reader(time));
      assert.equal(again[order.length - 1 - index], first[index]);
    }
  });

  test("reads off-grid seconds and a negative zero live, each time", () => {
    const { reader, reads } = live();
    const prepared: IAutoMovieMotionHumanPerformance.IDisplayReader =
      prepareHumanDisplayInstants(reader, [0, 1]);
    reads.length = 0;
    const between: IAutoMovieMotionHumanPerformance.IDisplayBatch = prepared(0.5);
    prepared(0.5);
    const negative: IAutoMovieMotionHumanPerformance.IDisplayBatch = prepared(-0);
    assert.deepEqual(reads, [0.5, 0.5, -0]);
    assert.deepEqual(between, live().reader(0.5));
    assert.ok(Object.is(negative.requestedTime, -0));
  });

  test("leaves an instant whose live read throws unprepared, so playback throws it as before", () => {
    const reads: number[] = [];
    const reader: IAutoMovieMotionHumanPerformance.IDisplayReader = Object.assign(
      (requestedTime: number): IAutoMovieMotionHumanPerformance.IDisplayBatch => {
        reads.push(requestedTime);
        if (requestedTime > 1) throw new Error(`no performance at ${requestedTime}`);
        return { requestedTime, time: requestedTime, people: [], props: [] };
      },
      { contacts: [] },
    );
    const prepared: IAutoMovieMotionHumanPerformance.IDisplayReader =
      prepareHumanDisplayInstants(reader, [0.5, 2]);
    assert.deepEqual(reads, [0.5, 2]);
    reads.length = 0;
    assert.equal(prepared(0.5).time, 0.5);
    assert.throws(() => prepared(2), /no performance at 2/);
    assert.deepEqual(reads, [2]);
  });

  test("keeps the live reader's contacts and reads live with no prepared instant", () => {
    const { reader, reads } = live();
    const prepared: IAutoMovieMotionHumanPerformance.IDisplayReader =
      prepareHumanDisplayInstants(reader, []);
    assert.equal(prepared.contacts, reader.contacts);
    prepared(1);
    assert.deepEqual(reads, [1]);
  });
});
