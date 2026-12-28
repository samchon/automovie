import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { gapToHumanSkin } from "./gapToHumanSkin";
import { layHumanLimbOnTrunk } from "./layHumanLimbOnTrunk";

/** Parallel round sections in millimetres, offset to put the bone close to one side. */
function cylinder(center: number, radius: number): IHumanLimbTube {
  return {
    reach: { from: 0, root: 0, tip: 1, to: 2, depth: 0.6, band: { from: 1, to: 0, near: 0.3 } },
    girdle: radius,
    frame: (place) => ({ origin: [center, 0, place], side: [1, 0, 0], front: [0, 1, 0], along: [0, 0, 1] }),
    at: (place, turn) => [
      center + radius * AutoMovieGeometryMath.cos(turn * Math.PI / 180),
      radius * AutoMovieGeometryMath.sin(turn * Math.PI / 180), place,
    ],
    placeOf: ([, , z]) => z,
    bearing: ([x, y]) => {
      const length: number = AutoMovieGeometryMath.hypot(x - center, y);
      return { direction: AutoMovieGeometryMath.atan2(y, x - center) * 180 / Math.PI, out: [(x - center) / length, y / length, 0] };
    },
    over: ([x, y]) => AutoMovieGeometryMath.hypot(x - center, y) - radius,
  };
}

test.each([12, 24])("a bare ring of %d points needs no bearings until it dives", (count): void => {
  const limb = cylinder(0, 40);
  const heel = cylinder(-16, 24);
  let bearings = 0;
  const measured: IHumanLimbTube = {
    ...limb,
    bearing(point, place) {
      ++bearings;
      return limb.bearing(point, place);
    },
  };
  for (let i = 0; i < count; ++i) {
    const turn = i * 360 / count;
    assert.deepEqual(layHumanLimbOnTrunk(measured, heel, 0, turn), limb.at(0, turn));
  }
  const unused = bearings;
  for (let i = 0; i < count; ++i) {
    const turn = i * 360 / count;
    assert.deepEqual(layHumanLimbOnTrunk(measured, heel, 1, turn), layHumanLimbOnTrunk(limb, heel, 1, turn));
  }
  assert.deepEqual([unused, bearings - unused], [0, count]);
});

test.each([12, 24])("an ankle already inside the heel uses no bone limit for %d outward rays", (count): void => {
  const ankle = cylinder(0, 40);
  const heel = cylinder(0, 44);
  let frames = 0;
  const measured: IHumanLimbTube = {
    ...ankle,
    frame(place) {
      ++frames;
      return ankle.frame(place);
    },
  };
  for (let i = 0; i < count; ++i) {
    const turn = i * 360 / count;
    const point = layHumanLimbOnTrunk(measured, heel, 1, turn);
    assert.deepEqual(point, layHumanLimbOnTrunk(ankle, heel, 1, turn));
    assert.ok(heel.over(point, 1) > -1 && heel.over(point, 1) < 0);
  }
  const idle = frames;
  for (let i = 0; i < count; ++i) {
    const turn = i * 360 / count;
    assert.deepEqual(layHumanLimbOnTrunk(measured, heel, 2, turn), layHumanLimbOnTrunk(ankle, heel, 2, turn));
  }
  assert.deepEqual([idle, frames - idle], [0, count]);
});

test("the inward crossing lies between the skin and its bone even beyond the outward search", (): void => {
  const limb = cylinder(0, 40);
  const heel = cylinder(-16, 24);
  // The outside reaches 40 mm, the heel reaches 8 mm. A 30 mm search falls 2 mm short.
  for (const [place, x] of [[0, 40], [0.5, 24], [1, 8], [2, 3.2]] as const) {
    const point = layHumanLimbOnTrunk(limb, heel, place, 0);
    assert.ok(Math.abs(point[0] - x) < 1e-9);
    assert.deepEqual(point.slice(1), [0, place]);
  }
  // Even when a longer search would leave through the opposite side.
  assert.equal(layHumanLimbOnTrunk({ ...limb, girdle: 80 }, cylinder(0, 6), 1, 0)[0], 6);
});


test("an ankle beyond the heel reaches the first skin inside its end plane", (): void => {
  const ankle = cylinder(0, 40);
  for (const heel of [cylinder(-16, 24), cylinder(5, 3)]) {
    const clipped: IHumanLimbTube = { ...heel, placeOf: ([x]) => x > 12 ? null : 1 };
    const point = layHumanLimbOnTrunk(ankle, clipped, 1, 0);
    assert.ok(Math.abs(point[0] - 8) < 1e-4);
    assert.ok(Math.abs(clipped.over(point, 1)) < 1e-4);
  }
  assert.equal(gapToHumanSkin({ ...cylinder(0, 24), placeOf: ([x]) => x > 12 ? null : 1 },
    [40, 0, 1], [1, 0, 0], 40), null);
});

test("the palm and heel meet the first side even when the ray passes out again", (): void => {
  for (const [center, radius, reach, entry] of [[0, 6, 18, -4], [5, 3, 10, -2], [8, 1, 10, -1]] as const) {
    const tube = cylinder(center, radius);
    const gap = gapToHumanSkin(tube, [10, 0, 1], [1, 0, 0], reach);
    assert.ok(gap !== null && Math.abs(gap - entry) < 1e-4);
    assert.ok(Math.abs(tube.over([10 + gap, 0, 1], 1)) < 1e-4);
    assert.equal(gapToHumanSkin(tube, [10, radius + 1, 1], [1, 0, 0], reach), null);
    assert.equal(gapToHumanSkin({ ...tube, placeOf: ([x]) => x < center ? null : 1 },
      [10, 0, 1], [1, 0, 0], reach), entry);
  }
  const heel = cylinder(5, 3);
  const leg = cylinder(0, 10);
  let starts = 0;
  let visits = 0;
  const measured: IHumanLimbTube = {
    ...heel,
    placeOf: (point) => {
      ++visits;
      if (point[0] === 10) ++starts;
      return heel.placeOf(point);
    },
  };
  assert.deepEqual(layHumanLimbOnTrunk(leg, measured, 0, 0), [10, 0, 0]);
  assert.equal(visits, 0);
  assert.deepEqual(layHumanLimbOnTrunk(leg, measured, 1, 0), [8, 0, 1]);
  assert.equal(starts, 1);
  // A jump with no zero is not a skin, even with opposite signs.
  assert.equal(gapToHumanSkin({ ...heel, over: ([x]) => x > 8 ? 1 : -1 },
    [10, 0, 1], [1, 0, 0], 5), null);
});

test("a zero halfway along a chord may be the exit, the entry or a tangent", (): void => {
  for (const [center, y, entry] of [[6, 0, 7], [4, 0, 5], [5, 1, 5]] as const) {
    const tube = cylinder(center, 1);
    const visits: number[] = [];
    const gap = gapToHumanSkin({
      ...tube, placeOf: (point) => { visits.push(point[0]); return tube.placeOf(point); },
    }, [10, y, 1], [1, 0, 0], 10);
    assert.ok(gap !== null && Math.abs(10 + gap - entry) < 1e-4);
    assert.ok(Math.abs(tube.over([10 + gap, y, 1], 1)) < 1e-4);
    assert.deepEqual(visits.slice(0, 3), [10, 0, 5]);
    assert.equal(visits.filter((x) => x === 5).length, 1);
    assert.ok(visits.length <= 3 + 25 + 25);
    if (y === 0) {
      assert.ok(tube.over([entry + 0.01, y, 1], 1) > 0 && tube.over([entry - 0.01, y, 1], 1) < 0);
      assert.ok(Math.abs(layHumanLimbOnTrunk(cylinder(0, 10), tube, 1, 0)[0] - entry) < 1e-4);
    }
  }
});

test.each([1, 2])("a chord brackets the first side before seeking a minimum at scale %s", (scale): void => {
  for (const center of [6, 8]) {
    const tube = cylinder(center * scale, scale);
    const visits: number[] = [];
    const gap = gapToHumanSkin({
      ...tube,
      placeOf: (point) => {
        visits.push(point[0]);
        return tube.placeOf(point);
      },
    }, [10 * scale, 0, 1], [1, 0, 0], 10 * scale);
    assert.ok(gap !== null);
    assert.ok(Math.abs(gap - (center + 1 - 10) * scale) < 1e-4);
    // Two ends, the middle, up to two halvings to find the inside and two secants on the near side.
    assert.ok(visits.length <= 2 + 1 + 2 + 2, visits.join());
    assert.equal(new Set(visits).size, visits.length);
  }
});
