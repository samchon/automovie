import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { raiseHumanDigit } from "./raiseHumanDigit";

test("the thumb leaves the palm at the mean rate halfway through its band", () => {
  // A unit gap over a flat palm makes the exposed share directly observable.
  const palm: IHumanLimbTube = {
    reach: { from: 0, to: 1, root: 0, depth: 0 },
    girdle: 1,
    frame: (place) => ({ origin: [0, place, 0], front: [0, 0, 1], side: [1, 0, 0], along: [0, 1, 0] }),
    placeOf: ([, y]) => y,
    bearing: () => ({ direction: 90, out: [0, 0, 1] }),
    over: ([, , z]) => z,
    at: (place) => [0, place, 0],
  };
  const band = HUMAN_FINGER_FORMS.thumb!.skin.reach.band!;
  const expose = (source: typeof band) => raiseHumanDigit({
    ...palm,
    reach: { ...palm.reach, band: { ...source, from: 0, to: 1 } },
    at: (place) => [0, place, 1],
  }, palm);
  const thumb = expose(band);
  const plain = expose({ from: band.from, to: band.to });
  const heights = (tube: IHumanLimbTube) =>
    [0, 0.25, 0.5, 0.75, 1].map((place) => tube.at(place, 90)[2]);
  assert.deepEqual(heights(plain), [0, 5 / 32, 1 / 2, 27 / 32, 1]);
  assert.deepEqual(heights(thumb), [0, 3 / 16, 1 / 2, 13 / 16, 1]);
});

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

test("a short toe stays buried up to the forefoot cap and emerges once without moving its sole", () => {
  const base: IHumanLimbTube = {
    reach: { from: 0, to: 2, root: 0, depth: 0, round: [{ from: 1, to: 2, power: 2 }] },
    girdle: 4,
    frame: (place) => ({ origin: [0, place, 0], front: [0, 0, 1], side: [1, 0, 0], along: [0, 1, 0] }),
    placeOf: ([, y]) => y,
    bearing: () => ({ direction: 90, out: [0, 0, 1] }),
    over: ([, , z]) => z - 2,
    at: (place) => [0, place, 2],
  };
  const digit: IHumanLimbTube = {
    ...base,
    reach: { from: 0, root: 0, to: 2, depth: 0.25, band: { from: 0, to: 0.5 }, crest: { from: 0, to: 2 } },
    at: (place, turn) => [3 * Math.cos(turn * Math.PI / 180), place, 3 * Math.sin(turn * Math.PI / 180)],
  };
  const toe = raiseHumanDigit(digit, base);
  // One millimetre of burial at the root reserves half a millimetre
  // at the crossing despite the ordinary band having ended earlier.
  assert.ok(humanApproximation.size(toe.at(1, 90)[2], 1.5));
  let emerged = false;
  for (let i = 0; i <= 32; ++i) {
    const place = i / 16;
    const gap = base.over(toe.at(place, 90), place);
    if (place <= 1) assert.ok(gap < 0);
    if (emerged) assert.ok(gap > 0);
    if (gap > 0) emerged = true;
    for (const turn of [0, 270]) assert.deepEqual(toe.at(place, turn), digit.at(place, turn));
  }
  assert.ok(emerged);
  assert.deepEqual(toe.at(2, 90), digit.at(2, 90));
});

test("only an upward crest on a closing base reserves the root depth", () => {
  // The cap and the open tube have the same section at the crossing.
  // With a 4 mm radius the digit's quarter-depth is one millimetre.
  const open: IHumanLimbTube = {
    reach: { from: 0, to: 1, root: 0, depth: 0 },
    girdle: 4,
    frame: (place) => ({ origin: [0, place, 0], front: [0, 0, 1], side: [1, 0, 0], along: [0, 1, 0] }),
    placeOf: ([, y]) => y,
    bearing: () => ({ direction: 90, out: [0, 0, 1] }),
    over: ([, , z]) => z,
    at: (place) => [0, place, 0],
  };
  const digit: IHumanLimbTube = {
    ...open,
    reach: { from: 0, root: 0, to: 2, depth: 0.25, band: { from: 0, to: 0.5 }, crest: { from: 0, to: 2 } },
  };
  const closed = { ...open.reach, to: 2, round: [{ from: 1, to: 2, power: 2 }] };
  for (const [rise, retained] of [[3, 2], [0.5, 0], [-2, -2]] as const) {
    const base: IHumanLimbTube = { ...open, over: ([, , z]) => z - rise };
    const toe = raiseHumanDigit(digit, { ...base, reach: closed });
    // Half the lift remains halfway from the crossing to the last crest.
    assert.ok(nclose(toe.at(1.5, 90)[2], retained / 2, 1e-12));
    assert.ok(nclose(raiseHumanDigit(digit, base).at(1.5, 90)[2], rise / 2, 1e-12));
    for (const turn of [0, 270]) assert.deepEqual(toe.at(1.5, turn), digit.at(1.5, turn));
    assert.deepEqual(toe.at(2, 90), digit.at(2, 90));
  }
});
