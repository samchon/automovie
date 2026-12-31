import { AutoMovieGeometryIllinois, AutoMovieGeometryMath, AutoMovieGeometryTolerance } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { frameHumanLimb } from "./frameHumanLimb";
import { guideHumanTrunk } from "./guideHumanTrunk";
import { tapeHumanPoints } from "./tapeHumanPoints";

test("a level waist and chest chord shares the turn towards the notch over both intervals", () => {
  const frame = frameHumanLimb([[0, 0, 0], [0, 100, 0]], [0, 0, 1]);
  const station = { girth: {}, front: 0, side: 0, ratio: 1, square: 0 };
  const form: IHumanLimbForm = {
    stations: [
      { ...station, place: 0, section: "waist" }, { ...station, place: 2, section: "chest" },
      { ...station, place: 3, corner: "front" }, { ...station, place: 3.5, corner: "behind" },
    ],
    reach: { from: 0, root: 0, to: 5, tip: 4, depth: 0 }, swellings: {},
  };
  const skin: IHumanLimbSkin = { middle: () => [0, 0], radius: (p) => p <= 2 ? 120 : 60 };
  const drawn = guideHumanTrunk(skin, form, frame, 0, false);
  for (const y of [0, 35, 100, 165, 200, 235, 265, 300]) {
    const expected = 120 - 0.002 * y * (y - 200);
    assert.ok(Math.abs(drawn.radius(y / 100, 90) - expected) < 1e-6);
    assert.equal(drawn.radius(y / 100, 0), skin.radius(y / 100, 0));
  }
});

test("Check anatomical construction and camera precision against independent limits on the trunk guide", () => {
  const frame = frameHumanLimb([[0, 0, 0], [0, 100, 0]], [0, 0, 1]);
  const station = { girth: {}, front: 0, side: 0, ratio: 1, square: 0 };
  const form: IHumanLimbForm = {
    stations: [
      { ...station, place: 0, section: "waist" }, { ...station, place: 2, section: "chest" },
      { ...station, place: 3, corner: "front" }, { ...station, place: 3.5, corner: "behind" },
    ],
    reach: { from: 0, root: 0, to: 5, tip: 4, depth: 0 }, swellings: {},
  };
  // Read at fixed physical levels, including halfway to the notch.
  // A change to the upper landmark adds y(y - 200) / 30000 of the edit.
  for (const change of [0, -4, 4, -2, 2, -1, 1, 0]) {
    const skin: IHumanLimbSkin = { middle: () => [0, 0], radius: (p) => p <= 2 ? 120 : 60 + change };
    const drawn = guideHumanTrunk(skin, form, frame, 0, false);
    for (const y of [0, 100, 200, 250, 300]) {
      const baseline = 120 - 0.002 * y * (y - 200);
      const difference = drawn.radius(y / 100, 90) - baseline;
      assert.ok(Math.abs(difference - change * y * (y - 200) / 30000) < 1e-6);
      assert.equal(drawn.radius(y / 100, 0), skin.radius(y / 100, 0));
    }
  }
});

test("the trunk meets both sides of the waist tangentially and reads each slope once", () => {
  const frame = frameHumanLimb([[0, 0, 0], [0, 100, 0]], [0, 0, 1]);
  const station = { girth: {}, front: 0, side: 0, ratio: 1, square: 0 };
  const form: IHumanLimbForm = {
    hip: { crotch: -3, seat: -2, highHip: -1, waist: 0, end: 2 },
    stations: [
      { ...station, place: -1 }, { ...station, place: 0, section: "waist", median: { behind: -120 } },
      { ...station, place: 2, section: "chest" },
      { ...station, place: 3, corner: "front" }, { ...station, place: 3.5, corner: "behind" },
    ],
    reach: { from: -1, root: -1, to: 5, tip: 4, depth: 0 }, swellings: {},
  };
  for (const count of [40, 80]) {
    let reads = 0;
    const skin: IHumanLimbSkin = {
      middle: () => [0, 0],
      radius: (place) => {
        if (place > 0 && place < 1) ++reads;
        return place <= 2 ? 120 : 60;
      },
    };
    const drawn = guideHumanTrunk(skin, form, frame, 0, false);
    for (const turn of [90, -90]) {
      assert.equal(drawn.radius(-1, turn), 120);
      assert.equal(drawn.radius(0, turn), 120);
    }
    assert.equal(reads, 0);
    for (let i = 1; i < count; ++i) for (const turn of [90, -90]) drawn.radius(-i / count, turn);
    assert.equal(reads, 4);
    for (const turn of [90, -90]) {
      const delta = 1e-4;
      const below = (120 - drawn.radius(-delta, turn)) / delta;
      const above = (drawn.radius(delta, turn) - 120) / delta;
      assert.ok(Math.abs(below - above) < 0.01, `${turn}: ${below} to ${above}`);
      assert.ok(Math.abs(drawn.radius(-1 + delta, turn) - 120) < 1e-6);
      assert.equal(drawn.radius(-0.5, 0), 120);
    }
  }
});

test("upper trunk queries skip seat supports and a lower query prepares them once", () => {
  const frame = frameHumanLimb([[0, 0, 0], [0, 100, 0]], [0, 0, 1]);
  const station = { girth: {}, front: 0, side: 0, ratio: 1, square: 0 };
  const form: IHumanLimbForm = {
    hip: { crotch: 0, seat: 1, highHip: 2, waist: 3, end: 5 },
    stations: [
      { ...station, place: 0 }, { ...station, place: 3, section: "waist" }, { ...station, place: 4, section: "chest" },
      { ...station, place: 5, corner: "front" }, { ...station, place: 5.5, corner: "behind" },
    ],
    reach: { from: 0, root: 0, to: 7, tip: 6, depth: 0 }, swellings: {},
  };
  const counts = [16, 32].map((n) => {
    let reads = 0;
    const skin: IHumanLimbSkin = {
      middle: () => [0, 0],
      radius: (place) => {
        if (place <= 2) ++reads;
        return 120 + place;
      },
    };
    const drawn = guideHumanTrunk(skin, form, frame, 0, false);
    for (let i = 0; i < n; ++i) assert.deepEqual(drawn.middle(3 + i / n), [0, 0]);
    const upper = reads;
    // With the rear support at -120 - place the correction at half span is 0.5 * 0.5².
    assert.ok(Math.abs(drawn.middle(1.5)[1] - 0.125) < 1e-9);
    const first = reads;
    for (let i = 1; i < n; ++i) drawn.middle(1 + i / n);
    assert.ok(first > 0 && first <= 4 * 90);
    return [upper, reads - first];
  });
  assert.deepEqual(counts, [[0, 0], [0, 0]]);
});

test("the two median tangents leave the waist tape level with at most one reading of the half section", () => {
  const frame = frameHumanLimb([[0, 0, 0], [0, 100, 0]], [0, 0, 1]);
  const station = { girth: {}, front: 0, side: 0, ratio: 1, square: 0 };
  const form: IHumanLimbForm = {
    hip: { crotch: -3, seat: -2, highHip: -1, waist: 0, end: 2 },
    stations: [
      { ...station, place: -1 }, { ...station, place: 0, section: "waist", median: { behind: -120 } },
      { ...station, place: 2, section: "chest" },
      { ...station, place: 3, corner: "front" }, { ...station, place: 3.5, corner: "behind" },
    ],
    reach: { from: -1, root: -1, to: 5, tip: 4, depth: 0 }, swellings: {},
  };
  for (const ratio of [1, 0.8]) for (const count of [72, 144]) {
    let reads = 0;
    const skin: IHumanLimbSkin = {
      middle: () => [0, 0],
      radius: (place, turn) => {
        if (place === 0) ++reads;
        const angle = turn * Math.PI / 180;
        return place <= 2 ? 120 / AutoMovieGeometryMath.hypot(AutoMovieGeometryMath.sin(angle), ratio * AutoMovieGeometryMath.cos(angle)) : 60;
      },
    };
    const drawn = guideHumanTrunk(skin, form, frame, 0, false);
    // Both guides have read their own point on the waist. A neck or chest query needs nothing else.
    drawn.radius(2, 45);
    assert.equal(reads, 2);
    const tape = (place: number) => tapeHumanPoints(Array.from({ length: count }, (_, i) => {
      const turn = 360 * i / count;
      const angle = turn * Math.PI / 180;
      const radius = drawn.radius(place, turn);
      return [radius * AutoMovieGeometryMath.cos(angle), radius * AutoMovieGeometryMath.sin(angle)] as const;
    }));
    const step = 1e-5;
    const slope = (tape(step) - tape(-step)) / (2 * step);
    // A twentieth of a millimetre per bone is 0.001 mm across the fit's 0.02-bone sampling interval.
    assert.ok(Math.abs(slope) < 0.05, `${ratio}, ${count} rays: ${slope} mm per bone`);
    assert.ok(reads <= 2 + 37, String(reads));
    const once = reads;
    for (let i = 1; i < count; ++i) drawn.radius(-i / count, 45);
    assert.equal(reads, once);
  }
});

test("a deep chest keeps the caliper on both sides of the sternum without searching for a new curve", () => {
  const mark: IHumanLimbForm.ISwelling = { place: 2, direction: 90, tissue: "fold", width: 20, height: 0.3, above: 0.28, below: 0.5 };
  for (const count of [8, 16]) {
    let depths = 0;
    const notch = (z: number) => new Proxy<[number, number, number]>([0, 300, z], {
      get(target, key, receiver) {
        if (key === "2") ++depths;
        return Reflect.get(target, key, receiver);
      },
    });
    for (let i = 0; i < count; ++i)
      assert.equal(guideHumanTrunk.sternum(mark, [0, 0, 165], [0, 150, 154 + i], notch(86), 160, 400), mark);
    // Only the upper secant needs the depth. A second reading would
    // enter the tangent integral even for a feasible parabola.
    assert.equal(depths, count);
    depths = 0;
    for (let i = 0; i < count; ++i) {
      const fitted = guideHumanTrunk.sternum(mark, [0, 0, 400], [0, 150, 410 + i], notch(90), 280, 420);
      assert.equal(fitted.height, 1);
      assert.ok(Math.abs(fitted.width * Math.PI / 180 * 280 - 42) < 1e-10);
    }
    assert.equal(depths, 2 * count);
  }
});

test("a projecting abdomen crosses the parabolic limit without a jump or a lost chest landmark", () => {
  const frame = frameHumanLimb([[0, 0, 0], [0, 100, 0]], [0, 0, 1]);
  const station = { girth: {}, front: 0, side: 0, ratio: 1, square: 0 };
  const form: IHumanLimbForm = {
    stations: [
      { ...station, place: 0, section: "waist" }, { ...station, place: 2, section: "chest" },
      { ...station, place: 3, corner: "front" }, { ...station, place: 3.5, corner: "behind" },
    ],
    reach: { from: 0, root: 0, to: 5, tip: 4, depth: 0 }, swellings: {},
  };
  const rate = Math.PI / (18 * 35);
  const at = (drop: number) => {
    const drawn = guideHumanTrunk({
      middle: () => [0, 0], radius: (p) => p <= 2 ? 150 : 150 - drop,
    }, form, frame, 0, false);
    return (y: number) => drawn.radius(y / 100, 90);
  };
  const edge = 15000 * rate;
  const shallow = at(edge - 1e-5);
  const steep = at(edge + 1e-5);
  for (let y = 0; y <= 300; y += 5)
    assert.ok(Math.abs(steep(y) - shallow(y)) < 1e-4, String(y));
  const deep = at(edge + 1);
  assert.equal(deep(0), 150);
  assert.equal(deep(200), 150);
  assert.equal(deep(300), 150 - edge - 1);
  const lean = (y: number) => AutoMovieGeometryMath.atan2(deep(y + 1) - deep(y - 1), 2);
  for (let y = 1; y <= 264; ++y)
    assert.ok(Math.abs(lean(y + 35) - lean(y)) <= 35 * rate, String(y));
});

test("inclined sections meet both straight neck lines despite an intervening shift in the section centre", () => {
  const frame = frameHumanLimb([[0, 0, 0], [0, 100, 20]], [0, 0, 1]);
  const station = (place: number, fields: Partial<IHumanLimbForm.IStation>): IHumanLimbForm.IStation =>
    ({ place, girth: {}, front: 0, side: 0, ratio: 1, square: 0, ...fields });
  const form: IHumanLimbForm = {
    stations: [
      station(0, { section: "waist" }), station(1, { section: "chest" }),
      station(2, { corner: "front" }), station(3, { corner: "behind" }), station(4, {}),
    ],
    reach: { from: 0, root: 0, to: 5, tip: 4, depth: 0 },
    swellings: {},
  };
  const skin: IHumanLimbSkin = { middle: (p) => [0, p === 3.5 ? 2 : 0], radius: () => 40 };
  const drawn = guideHumanTrunk(skin, form, frame, 0, false);
  assert.ok(Math.abs(drawn.radius(3.5, 90) - 38) < 1e-9);
  assert.ok(Math.abs(drawn.radius(3.5, -90) - 42) < 1e-9);
  assert.equal(drawn.radius(3.5, 0), 40);
  assert.equal(drawn.radius(2, 90), 40);
  assert.equal(drawn.radius(4, -90), 40);
});

test("the foremost sampled level can move while the chest section stays fixed", () => {
  const frame = frameHumanLimb([[0, 0, 0], [0, 100, 0]], [0, 0, 1]);
  const station = { girth: {}, front: 0, side: 0, ratio: 1, square: 0 };
  const form: IHumanLimbForm = {
    stations: [
      { ...station, place: 0, section: "waist" }, { ...station, place: 2, section: "chest" },
      { ...station, place: 3, corner: "front" }, { ...station, place: 3.5, corner: "behind" },
    ],
    reach: { from: 0, root: 0, to: 5, tip: 4, depth: 0 }, swellings: {},
  };
  // Equal projections of the two ends give an axis halfway between them.
  // With a level lower chord the axis lies halfway to the chest instead.
  for (const [waist, expected] of [[60, 150], [120, 100]] as const) {
    const skin: IHumanLimbSkin = { middle: () => [0, 0], radius: (p) => p === 0 ? waist : p === 2 ? 120 : 60 };
    const drawn = guideHumanTrunk(skin, form, frame, 0, false);
    const levels = Array.from({ length: 151 }, (_, i) => 2 * i);
    const best = levels.reduce((a, b) => drawn.radius(b / 100, 90) > drawn.radius(a / 100, 90) ? b : a);
    assert.equal(best, expected);
    for (const turn of [0, 45, 90, 135, 180])
      assert.ok(Math.abs(drawn.radius(2, turn) - 120) < 1e-9);
  }
});

test("breastbone and inclined plane solves stop at derived skin accuracy tolerances in bounded evaluations", () => {
  let aheadCalls: number = 0;
  const rawFrame = frameHumanLimb([[0, 0, 0], [0, 100, 15]], [0, 0, 1]);
  const countedFrame = Object.assign((place: number) => rawFrame(place), {
    ahead: (point: readonly [number, number, number], place: number): number => {
      ++aheadCalls;
      return rawFrame.ahead([point[0], point[1], point[2]], place);
    },
  });
  const station = { girth: {}, front: 0, side: 0, ratio: 1, square: 0 };
  const form: IHumanLimbForm = {
    stations: [
      { ...station, place: 0, section: "waist" }, { ...station, place: 2, section: "chest" },
      { ...station, place: 3, corner: "front" }, { ...station, place: 3.5, corner: "behind" },
    ],
    reach: { from: 0, root: 0, to: 5, tip: 4, depth: 0 }, swellings: {},
  };
  const solve = AutoMovieGeometryIllinois.root;
  const cut = (tight: boolean) => {
    let steps = 0;
    let preparing = true;
    const root = vi.spyOn(AutoMovieGeometryIllinois, "root").mockImplementation((read, a, b, tolerance, limit) =>
      solve((x) => {
        if (preparing) ++steps;
        return read(x);
      }, a, b, tight ? (preparing ? 1e-10 : 1e-6) : tolerance, limit));
    try {
      const drawn = guideHumanTrunk(
        { middle: () => [0, 0], radius: (p) => (p <= 2 ? 150 : 60) }, form, countedFrame, 0, false,
      );
      preparing = false;
      aheadCalls = 0;
      const radius = drawn.radius(2.5, 90);
      return { radius, steps, planes: aheadCalls };
    } finally {
      root.mockRestore();
    }
  };
  // Independently interpolate exp(-a k z) between waist and notch by
  // sine weights. Matching the chest gives a total turn of -1.40474922824
  // radians. Intersect that curve with (250,37.5) + r (-15,100)/hypot(15,100).
  const expected = 116.54059121135104;
  const fast = cut(false);
  const tight = cut(true);
  for (const { radius } of [fast, tight]) {
    assert.ok(Math.abs(radius - expected) < 0.01);
    assert.ok(AutoMovieGeometryTolerance.withinSize(radius, expected));
  }
  assert.notEqual(fast.radius, expected);
  assert.ok(fast.steps > 0 && fast.steps <= 13 && tight.steps > 13, JSON.stringify({ fast, tight }));
  assert.ok(fast.planes > 0 && fast.planes <= 6 && tight.planes > 6, JSON.stringify({ fast, tight }));
});
