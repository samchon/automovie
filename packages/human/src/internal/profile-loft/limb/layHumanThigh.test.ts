import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanFold } from "./IHumanFold";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { layHumanThigh } from "./layHumanThigh";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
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
const thigh: IHumanLimbTube = layHumanThigh(own, trunk, fold, [SEAT, TAPE, FREE], () => CLEAR);

const TURNS: readonly number[] = Array.from({ length: 24 }, (_, i) => 15 * i);
/** How far apart two points lie. */
const apart = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => V.norm(V.sub(a, b));
/** Point of the fold in a direction from the bone. Its sides are drawn out or in, so its own points stand beside their directions. */
function foldTowards(turn: number): readonly [number, number] {
  const [cos, sin]: [number, number] = [AutoMovieGeometryMath.cos(turn * Math.PI / 180), AutoMovieGeometryMath.sin(turn * Math.PI / 180)];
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
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(x, z) - AutoMovieGeometryMath.hypot(right, ahead)) < 1e-3, `${turn}: ${x}, ${z}`);
  }
});

test("the thigh never crosses the plane between the two", (): void => {
  for (let place: number = -0.1; place <= 0.6; place += 0.05)
    for (const turn of TURNS) assert.ok(thigh.at(place, turn)[0] >= 0, `${place.toFixed(2)} at ${turn}`);
});

test.each([0.054, 0.062])("the thigh follows a plane leaning by %s from the seat down", (lean): void => {
  // At the seat the plane lies at 1.6 or 0.8 mm, under the 1.75 mm allowance for the buried ends.
  const plane = (height: number): number => CLEAR - lean * (height - 750);
  const leaning: IHumanLimbTube = layHumanThigh(own, trunk, fold, [SEAT, TAPE, FREE], plane);
  for (let place: number = SEAT; place <= TAPE + 1e-9; place += 0.025) {
    const [inner, height]: AutoMovieVector3Tuple = leaning.at(place, 0);
    // With an upright way out of the seat it lies 0.8 beside the plane.
    assert.ok(Math.abs(inner - plane(height)) < 0.2, `${place.toFixed(3)}: ${inner} for ${plane(height)}`);
  }
});

test("a thigh that is rounder than its fold does not pass the plane on the way between them", (): void => {
  // Two heavy thighs under a hip that is broader than both, whose fold lies flat on the plane.
  const body = { hipCircumference: 1680, thighCircumference: 1160 } as typeof BODY;
  const hip: IHumanLimbTube = tube("hipCircumference", [[0, 700, 0], [0, 800, 0], [0, 900, 0]], [0, 2], body);
  const round: IHumanLimbTube = tube("thighCircumference", [[95, 850, 0], [115, 450, 0], [140, 50, 0]], [-0.1, 2], body, 83);
  const heavy: IHumanLimbTube = layHumanThigh(round, hip, shapeHumanFold(hip, [95, 850, 0], 12, 30, 1160), [SEAT, 0.075, 0.9], () => 12);
  for (let place: number = 0.1; place < 0.9; place += 0.05)
    for (const turn of TURNS) assert.ok(heavy.at(place, turn)[0] >= 12 - 1e-9, `${heavy.at(place, turn)[0].toFixed(1)}, ${place.toFixed(2)} at ${turn}`);
});

test("the thigh has the section of the fold at its tape and its own skin farther down", (): void => {
  for (const turn of TURNS) {
    const [x, y, z]: AutoMovieVector3Tuple = thigh.at(TAPE, turn);
    const [left, ahead] = foldTowards(turn);
    // The skin meets the chords between points of the outline 1 degree apart, which pass it by less than 0.1.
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

test.each([[20, 560], [20, 700], [100, 560], [100, 640], [100, 760]])("outside its bone a fold %d mm down with a tape of %d has the line of the hip and only its sides move", (way, girth): void => {
  const { at }: IHumanFold = foldOf(girth, way);
  const [left, , ahead] = trunk.at(1.5, 0);
  const radius: number = AutoMovieGeometryMath.hypot(left, ahead);
  /** The skin against that of the hip in the same direction, to the side and to the front or the back. */
  const sharesAt = (turns: readonly number[], axis: 0 | 1): number[] => turns.map((turn) => {
    const [cos, sin]: [number, number] = [-AutoMovieGeometryMath.cos(turn * Math.PI / 180), AutoMovieGeometryMath.sin(turn * Math.PI / 180)];
    const half: number = Math.sqrt(radius * radius - (95 * sin) * (95 * sin)) - 95 * cos;
    return (at(turn)[axis] - [95, 0][axis]!) / (half * [cos, sin][axis]!);
  });
  const [front, back]: number[][] = [[105, 120, 135, 150, 165], [195, 210, 225, 240, 255]];
  for (const shares of [sharesAt([...front!, ...back!], 0), sharesAt(front!, 1), sharesAt(back!, 1)])
    assert.ok(Math.max(...shares) - Math.min(...shares) < 2e-3, shares.join());
});

test("the shorter the tape, the rounder the fold is beside the other thigh", (): void => {
  /** Skin at the plane, by how far the fold lies within a millimetre of it. */
  const flats: number[] = [771, 758, 560].map((girth) => {
    const own: IHumanFold = foldOf(girth);
    const met: number[] = Array.from({ length: 721 }, (_, i) => own.at(i / 4 - 90)).filter(([left]) => left < CLEAR + 1).map(([, ahead]) => ahead);
    return Math.max(...met) - Math.min(...met);
  });
  assert.ok(flats[0]! > flats[1]! && flats[1]! >= flats[2]! && flats[2]! < 60, flats.join());
});
