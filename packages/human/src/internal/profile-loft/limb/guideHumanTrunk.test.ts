import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { frameHumanLimb } from "./frameHumanLimb";
import { guideHumanTrunk } from "./guideHumanTrunk";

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

test("a deep chest keeps the caliper on both sides of the sternum without searching for a new curve", () => {
  const mark: IHumanLimbForm.ISwelling = { place: 2, direction: 90, tissue: "fold", width: 20, height: 0.3, above: 0.28, below: 0.5 };
  const exp = vi.spyOn(M, "exp");
  try {
    for (const count of [8, 16]) {
      exp.mockClear();
      for (let i = 0; i < count; ++i)
        assert.equal(guideHumanTrunk.sternum(mark, [0, 0, 165], [0, 150, 154 + i], [0, 300, 86], 160, 400), mark);
      assert.equal(exp.mock.calls.length, 0);
      for (let i = 0; i < count; ++i) {
        const fitted = guideHumanTrunk.sternum(mark, [0, 0, 400], [0, 150, 410 + i], [0, 300, 90], 280, 420);
        assert.equal(fitted.height, 1);
        assert.ok(Math.abs(fitted.width * Math.PI / 180 * 280 - 42) < 1e-10);
      }
      assert.equal(exp.mock.calls.length, count);
    }
  } finally {
    exp.mockRestore();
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
  const lean = (y: number) => M.atan2(deep(y + 1) - deep(y - 1), 2);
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
  let breastboneSteps: number = 0;
  const drawn = guideHumanTrunk(
    { middle: () => [0, 0], radius: (p) => (p <= 2 ? 150 : 60) },
    form,
    countedFrame,
    0,
    false,
    undefined,
    undefined,
    () => {
      ++breastboneSteps;
    },
  );
  // Derived tolerance (0.001 / span) converges well below the 1e-10 evaluation count (18+ steps).
  assert.ok(breastboneSteps > 0 && breastboneSteps <= 14, `${breastboneSteps} breastbone steps`);
  aheadCalls = 0;
  const r = drawn.radius(2.5, 90);
  assert.ok(r > 60 && r < 150, `${r}`);
  // Derived 0.01 mm section plane intersection converges in far fewer evaluations than 1e-6 mm.
  assert.ok(aheadCalls <= 6, `${aheadCalls} plane intersection reads`);
});
