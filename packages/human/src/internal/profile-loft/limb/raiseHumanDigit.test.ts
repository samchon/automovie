import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { raiseHumanDigit } from "./raiseHumanDigit";

test.each([24, 48])("a buried digit shares its root across %i bearings and reads each closing section once", (n) => {
  let frames = 0;
  let starts = 0;
  let spans = 0;
  let probes = 0;
  const base: IHumanLimbTube = {
    reach: { from: -1, to: 1, root: -1, depth: 0 },
    girdle: 1,
    frame: (place) => {
      ++starts;
      return { origin: [0, place, 0], front: [0, 0, 1], side: [1, 0, 0], along: [0, 1, 0] };
    },
    placeOf: ([, y]) => {
      ++probes;
      return y < -0.5 ? null : y;
    },
    at: (place, turn) => {
      ++spans;
      return [turn < 180 ? 1 + place : -1 - place, place, 0];
    },
    bearing: () => ({ direction: 90, out: [0, 0, 1] }),
    over: () => 0,
  };
  const raised = raiseHumanDigit({
    ...base,
    frame: (place) => {
      ++frames;
      return { origin: [0, place, 0], front: [0, 0, 1], side: [1, 0, 0], along: [0, 1, 0] };
    },
    reach: { ...base.reach, band: { from: 0, to: 1 }, round: [{ from: 0, to: -1, power: 1 }] },
  }, base);
  assert.deepEqual([frames, starts, spans, probes], [0, 0, 0, 0]);
  for (let j = 0; j < 4; ++j) {
    const place = 0 - j / 4;
    for (let i = 0; i < n; ++i) {
      const point = raised.at(place, i * 360 / n);
      assert.equal(point[0], i < n / 2 ? 1 + place : -1 - place);
      assert.equal(point[1], place);
      assert.equal(point[2], 0);
    }
    assert.equal(starts, j === 3 ? 1 : 0);
  }
  assert.deepEqual([frames, spans, probes], [4, n + 8, 4 * n]);
});

test("the digit reads each crest candidate once and keeps the first on a tie", (): void => {
  let reads: number = 0;
  const base: IHumanLimbTube = {
    reach: { from: -2, to: 14.5, root: -2, depth: 0 },
    girdle: 4,
    frame: (place) => ({ origin: [0, place, 0], front: [0, 0, 1], side: [1, 0, 0], along: [0, 1, 0] }),
    placeOf: ([, y]) => {
      ++reads;
      return y;
    },
    bearing: () => ({ direction: 90, out: [0, 0, 1] }),
    over: ([, , z]) => z - 2,
    at: (place): AutoMovieVector3Tuple => [0, place, 0],
  };
  const reach = { ...base.reach, to: 28, band: { from: -2, to: -1 } };
  const plain: IHumanLimbTube = raiseHumanDigit({ ...base, reach }, base);
  assert.deepEqual(plain.at(14, 90), base.at(14, 90));
  assert.equal(reads, 0);
  // A back that stands out of the base comes down to it by the same law.
  for (const top of [2, 3, -2, -3]) {
    reads = 0;
    const raised: IHumanLimbTube = raiseHumanDigit(
      { ...base, reach: { ...reach, crest: { from: 0, to: 28 } } },
      { ...base, over: ([, , z]) => z - top },
    );
    // At the midpoint from 14 to 28 exactly half of the way remains.
    assert.ok(nclose(raised.at(21, 90)[2], top / 2, 1e-12));
    assert.deepEqual(raised.at(28, 90), base.at(28, 90));
    assert.equal(reads, 29);
  }
  reads = 0;
  const atEnd = raiseHumanDigit(
    { ...base, reach: { ...reach, crest: { from: 0, to: 28 } } },
    { ...base, reach: { ...base.reach, to: 28 } },
  );
  assert.equal(reads, 29);
  for (const place of [27, 27.99, 28])
    assert.deepEqual(atEnd.at(place, 90), base.at(place, 90));
  assert.equal(reads, 29);
});
