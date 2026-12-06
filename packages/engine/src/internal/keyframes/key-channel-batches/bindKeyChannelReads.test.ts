import type { IAutoMovieMotionPreparationSuccess } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionKeyCurve as Curve } from "../../../motion/AutoMovieEngineMotionKeyCurve";
import type { IAutoMovieEngineRefusal } from "../../../motion/IAutoMovieEngineRefusal";
import type { IMotionKeyLocation } from "../key-clock/IMotionKeyLocation";
import { prepare as prepareCurve } from "../key-curves/prepare";
import type { ICompiledMotionKeyChannel } from "../key-segments/ICompiledMotionKeyChannel";
import { bindKeyChannelReads } from "./bindKeyChannelReads";

describe("bindKeyChannelReads", () => {
  test("writes unique value selections without one measure record per channel", () => {
    const probe = counter();
    const channels = [stub(10, probe), stub(20, probe), stub(30, probe)];
    const where = location("inside", probe);
    let located: number = 0;
    const read = accept(bindKeyChannelReads(
      (): IMotionKeyLocation => (++located, where.at),
      channels,
      [
        { channel: 2, demand: "value" },
        { channel: 0, demand: "value" },
        { channel: 1, demand: "value" },
      ],
    ));
    for (const time of [0.5, 0.25, 0.5]) {
      assert.deepEqual(read(time), [30, 10, 20]);
    }
    assert.equal(located, 3);
    // Each read evaluates every selected value once and never a rate.
    assert.deepEqual(probe.values, [9, 0]);
    assert.equal(probe.rates, 0);
    // A measure record decides sharing from the location's kind, once per
    // channel; the direct path materializes none.
    assert.equal(where.types(), 0);
  });

  test("shares one value evaluation across repeated selections of a channel", () => {
    const probe = counter();
    const read = accept(bindKeyChannelReads(
      (): IMotionKeyLocation => location("key", probe).at,
      [stub(4, probe)],
      [{ channel: 0, demand: "value" }, { channel: 0, demand: "value" }],
    ));
    assert.deepEqual(read(1), [4, 4]);
    assert.deepEqual(probe.values, [1, 0]);
  });

  test("shares the outgoing rate as the incoming rate inside a span", () => {
    const probe = counter();
    const read = accept(bindKeyChannelReads(
      (): IMotionKeyLocation => location("inside", probe).at,
      [stub(1, probe), stub(2, probe)],
      [
        { channel: 0, demand: "sample" },
        { channel: 1, demand: "rate" },
        { channel: 0, demand: "incomingRate" },
      ],
    ));
    // The stub's outgoing rate is 100 times its value; incoming adds 1.
    assert.deepEqual(read(0.5), [{ value: 1, rate: 100 }, 200, 100]);
    assert.deepEqual(probe.values, [1, 0]);
    assert.equal(probe.rates, 2);
    assert.equal(probe.incoming, 0);
  });

  test("reads separate one-sided rates at a key", () => {
    const probe = counter();
    const read = accept(bindKeyChannelReads(
      (): IMotionKeyLocation => location("key", probe).at,
      [stub(3, probe)],
      [{ channel: 0, demand: "incomingRate" }, { channel: 0, demand: "rate" }],
    ));
    assert.deepEqual(read(2), [301, 300]);
    assert.equal(probe.rates, 2);
    assert.equal(probe.incoming, 1);
    assert.deepEqual(probe.values, [0, 0]);
  });

  test("returns an empty read without locating", () => {
    let located: number = 0;
    const read = accept(bindKeyChannelReads(
      (): IMotionKeyLocation => (++located, { type: "hold", key: 0 }),
      [],
      [],
    ));
    assert.deepEqual(read(1), []);
    assert.equal(located, 0);
  });

  test("refuses the first selection outside the integer channel range", () => {
    const probe = counter();
    const locate = (): IMotionKeyLocation => location("key", probe).at;
    for (const channel of [-1, 0.5, 2]) {
      const refused = bindKeyChannelReads(locate, [stub(1, probe), stub(2, probe)], [
        { channel: 0, demand: "value" },
        { channel, demand: "rate" },
        { channel: 7, demand: "value" },
      ]);
      assert.ok(!refused.success);
      assert.equal(refused.type, "channel");
      assert.equal(refused.axis, "selections[1].channel");
      assert.equal(refused.value, channel);
      assert.equal(refused.feasible?.minimum, 0);
      assert.equal(refused.feasible?.maximum, 1);
    }
    const none = bindKeyChannelReads(locate, [], [{ channel: 0, demand: "value" }]);
    assert.ok(!none.success);
    assert.equal(none.feasible, null);
    assert.deepEqual(probe.values, [0, 0]);
  });
});

interface ICounter {
  /** Value calls, and those that received another location than the read's. */
  values: [number, number];
  rates: number;
  incoming: number;
  last: IMotionKeyLocation | undefined;
}

function counter(): ICounter {
  return { values: [0, 0], rates: 0, incoming: 0, last: undefined };
}

/** A location whose kind counts its reads; the stubs never read it. */
function location(
  type: "inside" | "key",
  probe: ICounter,
): { at: IMotionKeyLocation; types(): number } {
  let reads: number = 0;
  const at: IMotionKeyLocation =
    type === "inside"
      ? {
          get type(): "inside" {
            ++reads;
            return "inside";
          },
          segment: 0,
          share: 0.5,
        }
      : {
          get type(): "key" {
            ++reads;
            return "key";
          },
          key: 1,
        };
  probe.last = at;
  return { at, types: (): number => reads };
}

function stub(
  value: number,
  probe: ICounter,
): ICompiledMotionKeyChannel<number, number, Curve.IPrepared> {
  return {
    prepared: accept(prepareCurve([{ type: "stop", time: 0, value }])),
    value: (at: IMotionKeyLocation): number => {
      ++probe.values[0];
      if (at !== probe.last) ++probe.values[1];
      return value;
    },
    rate: (at: IMotionKeyLocation, incoming: boolean): number => {
      ++probe.rates;
      if (at !== probe.last) ++probe.values[1];
      if (incoming) ++probe.incoming;
      return 100 * value + (incoming ? 1 : 0);
    },
  };
}

function accept<T>(
  result: IAutoMovieMotionPreparationSuccess<T> | IAutoMovieEngineRefusal,
): T {
  assert.ok(result.success);
  return result.value;
}
