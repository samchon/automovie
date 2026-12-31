import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftComposition } from "./ILoftComposition";
import { blendLoftReadings } from "./blendLoftReadings";
import { measureLoftGap } from "./measureLoftGap";
import { prepareLoftGapSkin } from "./prepareLoftGapSkin";
import { prepareLoftSolid } from "./prepareLoftSolid";

/** Width of the join, the cells of the finest part here, and their diagonal. */
const RADIUS: number = 8;
const FINE: number = 0.5;
const WIDE: number = Math.sqrt(3) * FINE;

/** A small tube. Only the size of its cells counts here. */
function part(name: string, detail: number): ILoftComposition.IPart {
  const ring = (y: number): AutoMovieVector3Tuple[] => Array.from({ length: 12 }, (_, i) => [3 * Math.cos(Math.PI * i / 6), y, 3 * Math.sin(Math.PI * i / 6)]);
  return { type: "part", name, frame: null, root: 0, solid: prepareLoftSolid({ detail, rows: [ring(0), ring(3), ring(6)], start: [0, -1, 0], end: [0, 7, 0] }) };
}
const [COARSE, SLIM] = [part("coarse", 2), part("fine", FINE)];

function read(of: ILoftComposition.IPart, distance: number, turn: number): ILoftComposition.IReading {
  return {
    distance, hold: 1, fold: 0,
    parts: [{ part: of, weight: 1, reading: { distance, normal: [Math.cos(turn), Math.sin(turn), 0], vertices: [0, 1, 2], shares: [1, 0, 0] } }],
  };
}
const blend = (low: number, apart: number, turn: number, passing?: boolean): ILoftComposition.IReading =>
  blendLoftReadings(read(COARSE, low, 0), read(SLIM, low + apart, turn), RADIUS, passing);

test("a gap between level skins is filled where the diagonal of a cell of the finest part does not fit across it", (): void => {
  // Between two walls the distances to both add up to the gap.
  for (const radius of [0, RADIUS]) for (const near of [0.1, 0.2]) {
    const across = (gap: number): number => blendLoftReadings(read(COARSE, near, 0), read(SLIM, gap - near, Math.PI), radius).distance;
    assert.ok(across(WIDE - 0.01) < 0);
    assert.equal(across(WIDE + 0.01), near);
    assert.equal(across(2 * WIDE), near);
  }
});

test("a wedge ends in a round that touches both skins, and a right angle keeps its edge", (): void => {
  for (const turn of [0.75 * Math.PI, 0.9 * Math.PI]) {
    // Two level skins through the origin, and the ball between them whose radius goes down with the square of the cosine.
    const ball: number = Math.cos(turn) ** 2 * WIDE / 2;
    const middle: number = ball / Math.cos(turn / 2);
    for (const share of [0.2, 0.5, 0.9]) {
      const { distance } = blendLoftReadings(read(COARSE, share * ball, 0), read(SLIM, share * ball, turn), 0);
      assert.ok(Math.abs(distance - Math.max((share - 1) * ball, ball - (1 - share) * middle)) < 1e-9, `${turn} ${share} ${distance}`);
    }
  }
  for (const turn of [0, 0.3, 0.5 * Math.PI])
    assert.ok(Math.abs(blendLoftReadings(read(COARSE, 0.1, 0), read(SLIM, 0.1, turn), 0).distance - 0.1) < 1e-12);
});

test("the distance has no step where the round begins and where the angle passes a right one", (): void => {
  const small: number = 1e-6;
  for (const passing of [true, false]) {
    for (const turn of [0.6 * Math.PI, 0.8 * Math.PI]) {
      // The ball between the skins touches the lower one in the foot of this point.
      const cosine: number = Math.cos(turn);
      const ball: number = cosine * cosine * WIDE / 2;
      const begins: number = (ball - 0.01) * (1 - cosine);
      assert.ok(Math.abs(blend(0.01, begins - small, turn, passing).distance - blend(0.01, begins + small, turn, passing).distance) < 1e-5);
    }
    for (const apart of [0, WIDE / 2, WIDE, RADIUS / 2])
      assert.ok(Math.abs(blend(0.1, apart, Math.PI / 2 - small, passing).distance - blend(0.1, apart, Math.PI / 2 + small, passing).distance) < 1e-5);
  }
});

test("a skin keeps its place beside a level one that never meets it, and two that meet pass over without a crease", (): void => {
  assert.equal(blend(1, RADIUS / 3, 0).distance, 1);
  const { distance } = blend(1, 0.1, 0);
  assert.ok(distance > 1 && distance < 1.1, `${distance}`);
  // Both skins change places at the same distance, so by symmetry the distance runs level there.
  const small: number = 1e-6;
  for (const turn of [0, 0.1, 0.5]) for (const side of [-1, 1]) {
    const off: number = blendLoftReadings(read(COARSE, 1 + side * small, 0), read(SLIM, 1 - side * small, turn), RADIUS).distance;
    assert.ok(Math.abs(off - blend(1, 0, turn).distance) < 1e-4 * small, `${turn} ${side}`);
  }
});

test("two level skins that run out pass over without a crease, whatever share each still has", (): void => {
  const small: number = 1e-6;
  for (const [coarse, slim] of [[1, 1], [0.5, 0.5], [0.2, 0.7], [0.9, 0], [0, 0]] as const) {
    const at = (off: number): ILoftComposition.IReading => blendLoftReadings(
      { ...read(COARSE, 1 + off, 0), hold: coarse }, { ...read(SLIM, 1 - off, 0), hold: slim }, RADIUS);
    const [before, after] = [at(-small), at(small)];
    // The slopes on both sides agree where the two distances lie on one line through the middle.
    assert.ok(Math.abs(before.distance + after.distance - 2 * at(0).distance) < 1e-4 * small, `${coarse} ${slim}`);
    const weight = ({ parts }: ILoftComposition.IReading): number => parts.find((entry) => entry.part === COARSE)!.weight;
    assert.ok(Math.abs(weight(before) - weight(after)) < 1e-4, `${coarse} ${slim} ${weight(before)} ${weight(after)}`);
    // A mean lies between both, so nothing swells.
    for (const { distance } of [before, after]) assert.ok(distance >= 1 - small && distance <= 1 + small, `${distance}`);
  }
});

test("partly held skins keep a continuous slope and influence as an oblique crossing changes sides", () => {
  const step = 1e-6;
  for (const turn of [0.2, Math.PI / 4, Math.PI / 2]) {
    for (const [a, b] of [[0.2, 0.8], [0.4, 0.4], [0, 0], [1, 0.5]] as const) {
      const at = (offset: number, swapped = false) => {
        const one = { ...read(COARSE, 1 + offset, 0), hold: a };
        const other = { ...read(SLIM, 1 - offset, turn), hold: b };
        return swapped ? blendLoftReadings(other, one, RADIUS) : blendLoftReadings(one, other, RADIUS);
      };
      const weight = (reading: ILoftComposition.IReading) =>
        reading.parts.find(({ part }) => part === COARSE)!.weight;
      const middle = at(0);
      const left = at(-step);
      const right = at(step);
      assert.ok(Math.abs(weight(middle) - weight(at(0, true))) < 1e-12);
      assert.ok(Math.abs(weight(left) - weight(right)) < 1e-4);
      const fromLeft = (middle.distance - left.distance) / step;
      const fromRight = (right.distance - middle.distance) / step;
      assert.ok(Math.abs(fromLeft - fromRight) < 1e-4);
      assert.ok(Math.abs(fromLeft - (a - b)) < 1e-4);
    }
  }
});

test("complementary shares of one skin keep the full round against a third skin", () => {
  const whole = read(COARSE, 0, 0);
  const cross = read(SLIM, 0, Math.PI / 2);
  for (const hold of [0.25, 0.5, 0.75]) {
    const shared = blendLoftReadings(
      { ...whole, hold },
      { ...read(SLIM, 0, 0), hold: 1 - hold },
      RADIUS,
    );
    assert.equal(shared.hold, 1);
    assert.equal(blendLoftReadings(shared, cross, RADIUS).distance,
      blendLoftReadings(whole, cross, RADIUS).distance);
  }
});

test("the floor between two skins that face each other has no step where they change places", (): void => {
  // Two walls at the same distance on both sides of the middle line, and the floor that they stand on.
  const web = (off: number): number => {
    const [one, two, floor] = [read(COARSE, 0.3 + off, 0), read(SLIM, 0.3 - off, Math.PI), read(COARSE, 0.7, 0.3 * Math.PI)];
    const gap = measureLoftGap([one, two].map(prepareLoftGapSkin), prepareLoftGapSkin(floor));
    return blendLoftReadings(blendLoftReadings(one, two, RADIUS), floor, RADIUS, true, undefined, undefined, gap).distance;
  };
  for (const off of [1e-3, 1e-5]) assert.ok(Math.abs(web(off) - web(-off)) < 4 * off, `${web(off) - web(-off)}`);
});

test("the order of the two readings does not matter", (): void => {
  for (const apart of [0.3, 1, 3]) for (const turn of [0.2, Math.PI / 2, 0.75 * Math.PI, Math.PI]) {
    const [low, high] = [read(COARSE, 0.1, 0), read(SLIM, 0.1 + apart, turn)];
    const [one, two] = [blendLoftReadings(low, high, RADIUS), blendLoftReadings(high, low, RADIUS)];
    assert.equal(one.distance, two.distance);
    const weights = ({ parts }: ILoftComposition.IReading): number[] => ["coarse", "fine"].map((name) => parts.find((entry) => entry.part.name === name)!.weight);
    assert.deepEqual(weights(one), weights(two));
  }
});

test("the weights sum to one, and equal skins that face each other share evenly", (): void => {
  for (const apart of [0, 1, 3]) for (const turn of [0.2, 2, Math.PI]) {
    const { parts } = blend(0.1, apart, turn);
    assert.ok(Math.abs(parts.reduce((sum, { weight }) => sum + weight, 0) - 1) < 1e-12);
  }
  for (const { weight } of blend(0.1, 0, Math.PI).parts) assert.ok(Math.abs(weight - 0.5) < 1e-9);
});

test("a fold of either skin narrows the round of a union and leaves that of a cut", (): void => {
  const width: number = RADIUS / 4;
  const [low, high] = [read(COARSE, 1, 0), read(SLIM, 1.5, Math.PI / 2)];
  const folded = (of: ILoftComposition.IReading): ILoftComposition.IReading => ({ ...of, fold: 1 / width });
  const narrow: number = blendLoftReadings(low, high, width).distance;
  assert.equal(blendLoftReadings(folded(low), high, RADIUS).distance, narrow);
  assert.equal(blendLoftReadings(low, folded(high), RADIUS).distance, narrow);
  assert.ok(blendLoftReadings(low, high, RADIUS).distance < narrow);
  assert.equal(blendLoftReadings(folded(low), high, RADIUS, false).distance, blendLoftReadings(low, high, RADIUS, false).distance);
});

test("skins that face each other beside a fold still join over the cells of the finest part", (): void => {
  const [low, high] = [read(COARSE, 0.1, 0), read(SLIM, 0.1, Math.PI)];
  assert.equal(blendLoftReadings({ ...low, fold: 1 / FINE }, high, RADIUS).distance, blendLoftReadings(low, high, RADIUS).distance);
  assert.ok(blendLoftReadings(low, high, RADIUS).distance < 0);
});

test("skins at a right angle and below join as wide as the radius, whatever their cells are", (): void => {
  for (const turn of [0, 0.3, 0.45 * Math.PI]) for (const passing of [true, false]) {
    const [low, high] = [read(COARSE, 1, 0), read(SLIM, 2, turn)];
    assert.equal(blendLoftReadings(low, high, RADIUS, passing).distance,
      blendLoftReadings(low, read(COARSE, 2, turn), RADIUS, passing).distance);
  }
});
