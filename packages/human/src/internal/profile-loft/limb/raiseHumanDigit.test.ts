import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { raiseHumanDigit } from "./raiseHumanDigit";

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
