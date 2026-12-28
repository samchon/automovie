import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IDeliveryTrack } from "./IDeliveryTrack";
import { refineDelivery } from "./refineDelivery";

function track(end: number): IDeliveryTrack {
  return {
    channel: {
      source: ["model", "m", "part", "p"],
      path: "weights",
      interpolation: "sampled",
      times: [0, 1],
    },
    metric: "weight",
    measure: "component",
    tolerance: 0.07,
    width: 1,
    keys: new Map([[0, [0]], [1, [end]]]),
  };
}

describe("refineDelivery", (): void => {
  test("visits the keys once when both tracks divide the same interval", (): void => {
    const tracks: IDeliveryTrack[] = [track(1), track(1)];
    let visits: number = 0;
    let probes: number = 0;
    for (const { keys } of tracks) {
      const list = keys.keys.bind(keys);
      keys.keys = () => {
        ++visits;
        return list();
      };
    }
    assert.ok(refineDelivery("film", 0, tracks, [0, 1], (time) => {
      ++probes;
      return [Float64Array.of(time * time), Float64Array.of(time * time)];
    }, (error) => assert.fail(error.reason)));
    assert.equal(visits, 2);
    assert.equal(probes, 7);
    for (const { keys } of tracks)
      assert.deepEqual([...keys], [[0, [0]], [1, [1]], [0.5, [0.25]]]);
  });

  test("retains a narrow peak visible only in a sibling's finer grid", (): void => {
    const peak: IDeliveryTrack = track(0);
    const probes: Set<number> = new Set();
    assert.ok(refineDelivery("film", 0, [track(1), peak], [0, 1], (time) => {
      assert.ok(!probes.has(time));
      probes.add(time);
      return [
        Float64Array.of(time * time),
        Float64Array.of(Math.max(0, 1 - Math.abs(8 * time - 1))),
      ];
    }, (error) => assert.fail(error.reason)));
    assert.deepEqual(peak.keys.get(0.125), [1]);
    assert.deepEqual(peak.keys.get(0.25), [0]);
  });
});
