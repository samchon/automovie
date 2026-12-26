import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { layHumanThigh } from "./layHumanThigh";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { reachHumanOval } from "./reachHumanOval";
import { shapeHumanFold } from "./shapeHumanFold";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Places on the leg, of whose bone 400 mm go to one place. */
const SEAT: number = 0;
const TAPE: number = 0.25;
const FREE: number = 0.5;
const CLEAR: number = 7;
const BODY = { hipCircumference: 940, thighCircumference: 560 } as Parameters<typeof prepareHumanLimbTube>[3];

/** A round tube round straight bones, as broad as the girth makes it. */
function tube(
  tape: "hipCircumference" | "thighCircumference", joints: readonly AutoMovieVector3Tuple[], [from, to]: readonly [number, number], body: typeof BODY = BODY, wall?: number,
): IHumanLimbTube {
  const stations: IHumanLimbForm.IStation[] = [from, to].map((place) => ({ place, girth: { [tape]: 1 }, ratio: 1, square: 0, side: 0, front: 0 }));
  return prepareHumanLimbTube(
    { stations, swellings: {}, reach: { from, to, root: from, depth: 0.5, ...(wall !== undefined && { wall: joints.map(() => wall) }) } }, joints, [0, 0, 1], body);
}
const trunk: IHumanLimbTube = tube("hipCircumference", [[0, 700, 0], [0, 800, 0], [0, 900, 0]], [0, 2]);
/** As every leg, it is cut at the plane between the two. */
const own: IHumanLimbTube = tube("thighCircumference", [[95, 850, 0], [95, 450, 0], [95, 50, 0]], [-0.1, 2], BODY, 95 - CLEAR);
const foldOf = (girth: number, way: number = 100): IHumanFold => shapeHumanFold(trunk, [95, 850, 0], CLEAR, way, girth);
const fold: IHumanFold = foldOf(560);
const thigh: IHumanLimbTube = layHumanThigh(own, trunk, fold, [SEAT, TAPE, FREE]);

const TURNS: readonly number[] = Array.from({ length: 24 }, (_, i) => 15 * i);
/** How far apart two points lie. */
const apart = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => V.norm(V.sub(a, b));
/** Point of the fold in a direction from the bone. Its sides are drawn out or in, so its own points stand beside their directions. */
function foldTowards(turn: number): readonly [number, number] {
  const [cos, sin]: [number, number] = [Math.cos(turn * Math.PI / 180), Math.sin(turn * Math.PI / 180)];
  const asideOf = ([left, ahead]: readonly [number, number]): number => ahead * cos - (95 - left) * sin;
  let [low, high]: [number, number] = [turn - 30, turn + 30];
  for (let round: number = 0; round < 40; ++round) {
    const middle: number = (low + high) / 2;
    if (asideOf(fold.at(middle)) < 0) low = middle;
    else high = middle;
  }
  return fold.at(low);
}
/** Tape round a fold, on the points that size it. */
const tapeOf = (section: IHumanFold): number => tapeHumanPoints(Array.from({ length: 42 }, (_, i) => section.at(360 * i / 42)));

test("the thigh is the half of the trunk at the seat", (): void => {
  const [right, , ahead]: AutoMovieVector3Tuple = trunk.at(1.5, 0);
  // The outer half of the directions meets no parting plane.
  for (const turn of TURNS.filter((one) => one >= 105 && one <= 255)) {
    const [x, y, z]: AutoMovieVector3Tuple = thigh.at(SEAT, turn);
    assert.equal(y, 850);
    assert.ok(Math.abs(Math.hypot(x, z) - Math.hypot(right, ahead)) < 1e-3, `${turn}: ${x}, ${z}`);
  }
});

test("the thigh never crosses the plane between the two", (): void => {
  for (let place: number = -0.1; place <= 0.6; place += 0.05)
    for (const turn of TURNS) assert.ok(thigh.at(place, turn)[0] >= 0, `${place.toFixed(2)} at ${turn}`);
});

test("a thigh that is rounder than its fold does not pass the plane on the way between them", (): void => {
  // Two heavy thighs under a hip that is broader than both, whose fold lies flat on the plane.
  const body = { hipCircumference: 1680, thighCircumference: 1160 } as typeof BODY;
  const hip: IHumanLimbTube = tube("hipCircumference", [[0, 700, 0], [0, 800, 0], [0, 900, 0]], [0, 2], body);
  const round: IHumanLimbTube = tube("thighCircumference", [[95, 850, 0], [115, 450, 0], [140, 50, 0]], [-0.1, 2], body, 83);
  const heavy: IHumanLimbTube = layHumanThigh(round, hip, shapeHumanFold(hip, [95, 850, 0], 12, 30, 1160), [SEAT, 0.075, 0.9]);
  for (let place: number = 0.1; place < 0.9; place += 0.05)
    for (const turn of TURNS) assert.ok(heavy.at(place, turn)[0] >= 12 - 1e-9, `${heavy.at(place, turn)[0].toFixed(1)}, ${place.toFixed(2)} at ${turn}`);
});

test("the thigh has the section of the fold at its tape and its own skin farther down", (): void => {
  for (const turn of TURNS) {
    const [x, y, z]: AutoMovieVector3Tuple = thigh.at(TAPE, turn);
    const [left, ahead] = foldTowards(turn);
    // The skin meets the chords between points of the outline 2 degrees apart, which pass it by less than 0.1.
    assert.ok(apart([x, y, z], [left, 750, ahead]) < 0.1, `${turn}: ${x}, ${y}, ${z} for ${left}, ${ahead}`);
    for (const place of [FREE, 1.5]) assert.deepEqual(thigh.at(place, turn), own.at(place, turn));
  }
});

test("the skin runs through the seat, the tape and the end of the fold without an edge", (): void => {
  const step: number = 1e-3;
  for (const place of [SEAT, TAPE, FREE]) for (const turn of TURNS) {
    const [before, at, after]: AutoMovieVector3Tuple[] = [place - step, place, place + step].map((one) => thigh.at(one, turn));
    // The skin goes 0.4 mm along the bone in a step, and a hundredth of that is a turn of half a degree.
    assert.ok(apart(V.sub(at!, before!), V.sub(after!, at!)) < 4e-3, `${place} at ${turn}: ${apart(V.sub(at!, before!), V.sub(after!, at!))}`);
  }
});

test.each([520, 560, 640, 680, 760])("a fold with a tape of %d mm has it", (girth): void => {
  assert.ok(Math.abs(tapeOf(foldOf(girth)) - girth) < 0.02, `${tapeOf(foldOf(girth))}`);
});

/** How far the outer half of a fold departs at most from the line of the hip, with its sides back at those of the hip. */
function leaveHip({ at, outside, front, back, seat }: IHumanFold): number {
  const radius: number = Math.hypot(...trunk.at(1.5, 0).filter((_, axis) => axis !== 1));
  return Math.max(...TURNS.filter((one) => one > 90 && one < 270).map((turn) => {
    const [left, ahead] = at(turn);
    return Math.abs(Math.hypot(95 + (left - 95) * (seat.outside - 95) / (outside - 95), ahead * (ahead > 0 ? seat.front / front : seat.back / back)) - radius);
  }));
}

test("the longer the tape, the nearer the outer half comes to the line of the hip", (): void => {
  // The oval has about 716 and the half with its plane 731.7. The side and the front go out by 25 together, which is 40 of tape.
  const [far, near]: number[] = [758, 771].map((girth) => {
    const own: IHumanFold = foldOf(girth);
    const { flat, seat }: IHumanFold = own;
    /** The greatest way between the half of the hip and the oval of its breadth and depth. */
    const most: number = Math.max(...TURNS.map((turn) => {
      const [x, , z]: AutoMovieVector3Tuple = thigh.at(SEAT, turn);
      const way: number = Math.hypot(x - 95, z);
      return Math.abs(reachHumanOval({ ...seat, inside: CLEAR }, [95, 0], [(x - 95) / way, z / way]) - way);
    }));
    const off: number = leaveHip(own);
    // The section goes from the half to the oval by what is not flat, and to keep its front and its back it is drawn out by no more than that again.
    assert.ok(off <= 2 * (1 - flat) * most + 0.02, `${off} at ${flat} of ${most}`);
    return off;
  });
  assert.ok(near! < far! / 2, `${near} for ${far}`);
});

test("on a short way down the fold keeps the line of the hip, whatever its tape", (): void => {
  // Two parabolas with a radius of 40 mm go 2.5 aside on a way of 20, and the sides are drawn back by no more than that again.
  for (const girth of [640, 700, 718]) assert.ok(leaveHip(foldOf(girth, 20)) < 2 * 20 * 20 / 160, `${leaveHip(foldOf(girth, 20))} at ${girth}`);
});
