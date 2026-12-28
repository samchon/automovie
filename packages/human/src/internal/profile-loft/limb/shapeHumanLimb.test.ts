import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_MEDIAN_CORNER } from "./HUMAN_MEDIAN_CORNER";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import { shapeHumanLimb } from "./shapeHumanLimb";

const RADIUS: number = 50;

test("a neck trial changes the upper side without moving the ribs through the shoulder or the reflected seat", () => {
  // Vary only the neck breadth in an upright tube with fixed centre and depth.
  const draw = (neck: number): IHumanLimbSkin => {
    const widths: number[] = [80, 65, 85, 100, neck, 25];
    const stations: IHumanLimbForm.IStation[] = widths.map((half, place) => ({
      girth: {}, place, front: 0, side: 0, ratio: 50 / half, square: 0,
      ...(place === 3 && { corner: "front" as const, beside: half }),
    }));
    return shapeHumanLimb({ stations, swellings: {}, reach: { from: -1, root: 0, to: 5, even: true, depth: 0 } },
      widths.map((half) => (half + 50) / 2), {});
  };
  const [narrow, broad] = [draw(35), draw(60)] as const;
  for (const turn of [0, 180]) {
    for (const place of [-0.5, 0.5, 1.25, 1.75, 2])
      assert.equal(narrow.radius(place, turn), broad.radius(place, turn));
    assert.ok(Math.abs(broad.radius(4, turn) - narrow.radius(4, turn) - 25) < 1e-9);
    for (const skin of [narrow, broad]) {
      const side = (place: number): number => skin.radius(place, turn);
      // A common tangent at the maximum makes the second difference quadratic in the step.
      const change = (step: number): number => Math.abs(side(3 + step) + side(3 - step) - 2 * side(3));
      assert.ok(change(0.001) < change(0.002) / 3);
    }
  }
});

/** A limb of three equal stations, of which the middle one may state something of its own. */
function shape(own: Partial<IHumanLimbForm.IStation> = {}): IHumanLimbSkin {
  const stations: IHumanLimbForm.IStation[] = [0, 1, 2].map((place) => ({
    place, girth: {}, ratio: 1.2, square: 0, side: 0, front: 0.1, ...(place === 1 && own),
  }));
  return shapeHumanLimb({ stations, swellings: {}, reach: { from: 0, root: 0, to: 2, depth: 0 } }, stations.map(() => RADIUS), {});
}

/** Way from the bones back to the skin. */
const back = (skin: IHumanLimbSkin, place: number): number => skin.radius(place, 270) - skin.middle(place)[1];

test("a station's depth behind the bones is what it states", (): void => {
  assert.ok(Math.abs(back(shape({ behind: 0.9 }), 1) - 0.9 * RADIUS) < 1e-9);
  assert.ok(Math.abs(back(shape({ behind: 1.2 }), 1) - 1.2 * RADIUS) < 1e-9);
});

test("a hollow before the bones alone leaves the sides, the front and the back", (): void => {
  const [plain, hollow] = [shape(), shape({ squareAhead: -0.2 })];
  for (const direction of [0, 90, 180, 225, 270, 315])
    assert.ok(Math.abs(hollow.radius(1, direction) - plain.radius(1, direction)) < 1e-9, `${direction}`);
  // Where the half breadth and a depth of 1.2 times it count alike, the skin stands a fifth inside the ellipse.
  const alike: number = AutoMovieGeometryMath.atan2(1.2, 1) * 180 / Math.PI;
  for (const direction of [alike, 180 - alike])
    assert.ok(Math.abs(hollow.radius(1, direction) - 0.8 * plain.radius(1, direction)) < 1e-9, `${direction}`);
});

test("a station that gives its back alone leaves the front and the sides to its neighbours", (): void => {
  const [plain, back270]: [IHumanLimbSkin, IHumanLimbSkin] = [shape(), shape({ alone: "behind", behind: 1.2, ratio: 0.5, front: 0.6 })];
  for (const direction of [0, 90, 180])
    assert.ok(Math.abs(back270.radius(1, direction) - plain.radius(1, direction)) < 1e-9, `${direction}`);
  assert.ok(Math.abs(back(back270, 1) - 1.2 * RADIUS) < 1e-9);
});

test("an outer side that falls from station to station is level at none of them, though the section is narrowest there", (): void => {
  // Half breadths of 50, 40 and 48 whose outer side lies 60, 52 and 44 from the bone, as from the shoulder to the upper arm.
  const [halves, outer] = [[50, 40, 48], [60, 52, 44]] as const;
  const stations: IHumanLimbForm.IStation[] = halves.map((half, place) => ({ place, girth: {}, ratio: 1, square: 0, side: (half - outer[place]!) / half, front: 0 }));
  const skin: IHumanLimbSkin = shapeHumanLimb({ stations, swellings: {}, reach: { from: 0, root: 0, to: 2, depth: 0 } }, halves, {});
  const out = (place: number): number => skin.radius(place, 180) - skin.middle(place)[0];
  outer.forEach((own, place) => assert.ok(Math.abs(out(place) - own) < 1e-9, `${place}`));
  // The straight way falls by 0.8 within a tenth of a bone.
  for (let place: number = 0.1; place < 2; place += 0.1) assert.ok(out(place - 0.05) - out(place + 0.05) > 0.4, `at ${place}`);
});

test("it changes nothing before the bones, beside them or at the other stations", (): void => {
  const [plain, flat] = [shape(), shape({ behind: 0.9 })];
  for (const place of [0, 1, 2]) for (const direction of [0, 45, 90, 135, 180])
    assert.ok(Math.abs(plain.radius(place, direction) - flat.radius(place, direction)) < 1e-9);
  for (const place of [0, 2]) assert.ok(Math.abs(back(plain, place) - back(flat, place)) < 1e-9);
});

test.each([["front", 90, 1], ["behind", 270, -1]] as const)("a corner %s bends the median within a finger's breadth and is rounder beside it", (corner, median, way): void => {
  const stations: IHumanLimbForm.IStation[] = [0.5, 0.3, 0.1, 0.1, 0.1].map((front, place) => ({
    place, girth: {}, ratio: 1.2, square: 0, side: 0, front: way * front, median: { middle: 0 }, ...(place === 2 && { corner }),
  }));
  const skin: IHumanLimbSkin = shapeHumanLimb({ stations, swellings: {}, reach: { from: 0, root: 0, to: 4, depth: 0 } }, stations.map(() => RADIUS), {});
  const height = (place: number, direction: number): number =>
    skin.middle(place)[1] + skin.radius(place, direction) * AutoMovieGeometryMath.sin(direction * Math.PI / 180);
  /** How much the slope of the skin changes from one side of the corner to the other, in millimetres a bone. */
  const bend = (direction: number, step: number): number =>
    Math.abs(height(2 + step, direction) - 2 * height(2, direction) + height(2 - step, direction)) / step;
  // The front has fallen by a fifth of the radius in each bone and stays there.
  assert.ok(bend(median, HUMAN_MEDIAN_CORNER.least) > 0.1 * RADIUS / 2, `${bend(median, HUMAN_MEDIAN_CORNER.least)}`);
  // Skin has no edge. Near the corner the turn is as small as the way over which it is read.
  for (const direction of [median, median - 20, median + 45])
    assert.ok(bend(direction, 1e-3) < 0.02 * 0.2 * RADIUS, `${bend(direction, 1e-3)} at ${direction}`);
  for (const aside of [45, 60]) for (const direction of [median - aside, median + aside])
    assert.ok(bend(direction, 1e-3) < bend(median, 1e-3) / 2, `${bend(direction, 1e-3)} at ${direction}`);
});

test("a front corner whose section middle shifts from the chest to the shoulder draws no crease across the collarbone or side", (): void => {
  // Lower stations carry a positive chest middle (+15 mm) while the shoulder and neck sit behind the spine (-35 mm).
  const stations: IHumanLimbForm.IStation[] = [
    { place: 0, girth: {}, ratio: 0.8, square: 0, side: 0, front: 0.15 },
    { place: 1, girth: {}, ratio: 0.8, square: 0, side: 0, front: 0.15 },
    { place: 2, girth: {}, ratio: 0.6, square: 0, side: 0, front: -0.35, corner: "front", beside: 150, median: { front: 60, middle: -35 } },
    { place: 3, girth: {}, ratio: 0.8, square: 0, side: 0, front: -0.35, median: { front: 60, middle: -35 } },
    { place: 4, girth: {}, ratio: 0.9, square: 0, side: 0, front: -0.35, median: { front: 60, middle: -35 } },
  ];
  const skin: IHumanLimbSkin = shapeHumanLimb(
    { stations, swellings: {}, reach: { from: 0, root: 0, to: 4, even: true, depth: 0 } },
    [100, 100, 100, 70, 60],
    {},
  );
  const zAt = (place: number, direction: number): number =>
    skin.middle(place)[1] + skin.radius(place, direction) * AutoMovieGeometryMath.sin(direction * Math.PI / 180);
  const kink = (direction: number, step: number): number =>
    Math.abs(zAt(2 + step, direction) - 2 * zAt(2, direction) + zAt(2 - step, direction)) / step;
  // Every direction from the back (-30) through the side (0) and collarbone (30, 60) to the median (90) is C1-smooth at the notch
  // (smooth curvature scales as O(step), whereas a middle-line corner stays ~50-70 mm/bone regardless of step).
  for (const direction of [-30, 0, 30, 60, 90])
    assert.ok(kink(direction, 1e-4) < 0.1, `kink ${kink(direction, 1e-4).toFixed(3)} mm/bone at ${direction} deg`);
});

test("a limb that is even at its first station is greatest there and runs alike on both sides", (): void => {
  const stations: IHumanLimbForm.IStation[] = [0, 1, 2].map((place) => ({ place, girth: {}, ratio: 1.2, square: 0, side: 0, front: 0.1 }));
  const skin: IHumanLimbSkin = shapeHumanLimb(
    { stations, swellings: {}, reach: { from: -0.5, root: 0, to: 2, even: true, depth: 0 } }, [50, 40, 45], {});
  for (const direction of [0, 45, 90, 200, 270]) {
    for (const off of [0.01, 0.2, 0.5])
      assert.ok(Math.abs(skin.radius(off, direction) - skin.radius(-off, direction)) < 1e-9, `${off} at ${direction}`);
    assert.ok(skin.radius(0, direction) > skin.radius(0.2, direction));
  }
});

test("a limb beside a wall lies flat before it and keeps its other side", (): void => {
  const stations: IHumanLimbForm.IStation[] = [0, 1, 2].map((place) => ({ place, girth: {}, ratio: 1.2, square: 0, side: 0, front: 0.1 }));
  const shapeAt = (wall?: readonly number[]): IHumanLimbSkin => shapeHumanLimb(
    { stations, swellings: {}, reach: { from: 0, root: 0, to: 2, depth: 0, ...(wall && { wall }) } }, stations.map(() => RADIUS), {});
  const WALL: number = 40;
  const [plain, flat] = [shapeAt(), shapeAt([WALL, WALL, WALL])];
  assert.ok(plain.radius(1, 0) > WALL);
  for (const direction of [-60, -30, 0, 30, 60])
    assert.ok(flat.radius(1, direction) * AutoMovieGeometryMath.cos(direction * Math.PI / 180) <= WALL + 1e-9, `${direction}`);
  for (const direction of [120, 180, 240])
    assert.ok(Math.abs(flat.radius(1, direction) - plain.radius(1, direction)) < 1e-9, `${direction}`);
});

test("a limb that only touches a wall stays nearly round there", (): void => {
  const stations: IHumanLimbForm.IStation[] = [0, 1, 2].map((place) => ({ place, girth: {}, ratio: 1.2, square: 0, side: 0, front: 0.1 }));
  const shapeAt = (wall?: readonly number[]): IHumanLimbSkin => shapeHumanLimb(
    { stations, swellings: {}, reach: { from: 0, root: 0, to: 2, depth: 0, ...(wall && { wall }) } }, stations.map(() => RADIUS), {});
  const plain: IHumanLimbSkin = shapeAt();
  const touch: number = plain.radius(1, 0);
  const beside: IHumanLimbSkin = shapeAt([touch, touch, touch]);
  // The skin comes to the wall over 0.06 of its mean radius of 50, and loses a quarter of that where both agree.
  const most: number = 0.06 * RADIUS / 4;
  for (const direction of [-60, -30, 0, 30, 60]) {
    const less: number = plain.radius(1, direction) - beside.radius(1, direction);
    assert.ok(less >= 0 && less <= most + 1e-9, `${less} at ${direction}`);
  }
});

test("a limb comes to a wall and leaves it without an edge along it", (): void => {
  // It grows by 40 mm in 100, which is one bone here, and passes the wall halfway. A bare cut would turn there by 0.4.
  const stations: IHumanLimbForm.IStation[] = [0, 1, 2].map((place) => ({ place, girth: {}, ratio: 1, square: 0, side: 0, front: 0 }));
  const skin: IHumanLimbSkin = shapeHumanLimb(
    { stations, swellings: {}, reach: { from: 0, root: 0, to: 2, depth: 0, wall: [60, 60, 60] } }, [20, 60, 100], {});
  // Over 10 mm to each side the slope of a skin with a radius of 30 mm changes by a third.
  for (let place: number = 0.2; place < 1.8; place += 0.02) {
    const change: number = (skin.radius(place - 0.1, 0) - 2 * skin.radius(place, 0) + skin.radius(place + 0.1, 0)) / 10;
    assert.ok(Math.abs(change) < 1 / 3, `${change} at ${place}`);
  }
});

test("a station that states none is an ellipse, as deep behind its middle as before it", (): void => {
  const skin: IHumanLimbSkin = shape();
  for (const place of [0, 0.4, 1, 1.7]) for (const direction of [30, 60, 90])
    assert.ok(Math.abs(skin.radius(place, direction) - skin.radius(place, -direction)) < 1e-9);
});

test("radiusUnwalled matches a wall-free skin bit-for-bit and negative integer angles match exact trigonometry", (): void => {
  const stations: IHumanLimbForm.IStation[] = [0, 1, 2].map((place) => ({
    place, girth: {}, ratio: 1.15, square: 0.08, squareAhead: -0.05, side: 0.12, front: 0.09,
  }));
  const swellings: IHumanLimbForm["swellings"] = {
    muscle: { place: 1, direction: 55, height: 0.1, above: 0.5, below: 0.5, width: 25, paired: true },
  };
  const heights = { muscle: 8 };
  const radii = [48, 56, 44];
  const baseForm: IHumanLimbForm = {
    stations, swellings, reach: { from: 0, root: 0, to: 2, depth: 0, round: [{ from: 0.2, to: 0, power: 2 }] },
  };
  const unwalled = shapeHumanLimb(baseForm, radii, heights);
  const walled = shapeHumanLimb(
    { ...baseForm, reach: { ...baseForm.reach, wall: [38, 38, 38] } },
    radii,
    heights,
    undefined,
    shapeHumanLimb.prepareLifts(swellings, heights),
  );
  for (const place of [0.1, 0.7, 1.0, 1.6]) {
    assert.ok(Object.is(walled.middle(place)[0], unwalled.middle(place)[0]));
    assert.ok(Object.is(walled.middle(place)[1], unwalled.middle(place)[1]));
    for (const direction of [-90, -45, -1, 0, 15, 45, 90, 180, 270, 359])
      assert.ok(Object.is(walled.radiusUnwalled(place, direction), unwalled.radius(place, direction)), `${place}@${direction}`);
  }
});
