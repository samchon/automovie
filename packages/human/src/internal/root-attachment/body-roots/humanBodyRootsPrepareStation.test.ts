import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanBodyRootsPrepareStation } from "./humanBodyRootsPrepareStation";
import { humanBodyRootsStation } from "./humanBodyRootsStation";

/** `[station, phase]` samples out of phase order, behind counting getters. */
function loop(): { samples: [number, number][]; stored: [number, number][]; reads: () => number } {
  let reads: number = 0;
  const stored: [number, number][] = [
    [2, 4],
    [1, 0.5],
    [6, 5.5],
    [3, 2],
  ];
  const samples: [number, number][] = stored.map(
    (plain: [number, number]): [number, number] => {
      const sample: [number, number] = [0, 0];
      for (let c: number = 0; c < 2; ++c)
        Object.defineProperty(sample, c, {
          get: (): number => {
            ++reads;
            return plain[c]!;
          },
        });
      return sample;
    },
  );
  return { samples, stored, reads: (): number => reads };
}

describe("humanBodyRootsPrepareStation", (): void => {
  test("orders the loop once and interpolates by wrapped phase from its own copy", (): void => {
    const { samples, stored, reads } = loop();
    const station: (t: number) => number = humanBodyRootsPrepareStation(samples);
    // Each sample's station and phase are read once.
    assert.equal(reads(), 2 * samples.length);

    // Linear in phase between neighbours, the closing span from 5.5 round
    // to 0.5 + 2 pi.
    const closing: number = 0.5 + 2 * Math.PI - 5.5;
    const cases: [number, number][] = [
      [0.5, 1],
      [1.25, 1 + (2 * 0.75) / 1.5],
      [3, 3 - (1 * 1) / 2],
      [4, 2],
      [6, 6 - (5 * 0.5) / closing],
      [0.1, 6 - (5 * (0.1 + 2 * Math.PI - 5.5)) / closing],
      [-1, 2 + (4 * (2 * Math.PI - 1 - 4)) / 1.5],
      [1.25 + 4 * Math.PI, 1 + (2 * 0.75) / 1.5],
    ];
    for (const [t, expected] of [...cases, ...[...cases].reverse()]) {
      assert.ok(nclose(station(t), expected, 1e-12), `phase ${t}`);
      // The one-shot reader agrees, preparing anew on every call.
      const before: number = reads();
      assert.ok(nclose(humanBodyRootsStation(samples, t), expected, 1e-12));
      assert.equal(reads() - before, 2 * samples.length);
    }

    // Samples moved after preparation leave the prepared reader alone.
    const prepared: number = reads();
    stored[1]![0] = 9;
    assert.ok(nclose(station(0.5), 1, 1e-12));
    assert.ok(nclose(station(1.25), 1 + (2 * 0.75) / 1.5, 1e-12));
    assert.equal(reads(), prepared);
    assert.ok(nclose(humanBodyRootsPrepareStation(samples)(0.5), 9, 1e-12));
  });
});
