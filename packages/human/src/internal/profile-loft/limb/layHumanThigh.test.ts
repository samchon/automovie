import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { layHumanThigh } from "./layHumanThigh";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

/** Places on the leg, of whose bone 400 mm go to one place. */
const SEAT: number = 0;
const TAPE: number = 0.25;
const BODY = { hipCircumference: 940, thighCircumference: 560 } as Parameters<typeof prepareHumanLimbTube>[3];

/** A round tube round straight bones, as broad as the girth makes it. */
function tube(tape: "hipCircumference" | "thighCircumference", joints: readonly AutoMovieVector3Tuple[], [from, to]: readonly [number, number]): IHumanLimbTube {
  const stations: IHumanLimbForm.IStation[] = [from, to].map((place) => ({ place, girth: { [tape]: 1 }, ratio: 1, square: 0, side: 0, front: 0 }));
  return prepareHumanLimbTube({ stations, swellings: {}, reach: { from, to, root: from, depth: 0.5 } }, joints, [0, 0, 1], BODY);
}
const trunk: IHumanLimbTube = tube("hipCircumference", [[0, 700, 0], [0, 800, 0], [0, 900, 0]], [0, 2]);
const own: IHumanLimbTube = tube("thighCircumference", [[95, 850, 0], [95, 450, 0], [95, 50, 0]], [-0.1, 2]);
const thigh: IHumanLimbTube = layHumanThigh(own, trunk, SEAT, TAPE);

const TURNS: readonly number[] = Array.from({ length: 24 }, (_, i) => 15 * i);
/** How far apart two points lie. */
const apart = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => V.norm(V.sub(a, b));

test("the thigh is the half of the trunk at the seat", (): void => {
  // The outer half of the directions meets no parting plane.
  for (const turn of TURNS.filter((one) => one >= 105 && one <= 255)) {
    const [x, y, z]: AutoMovieVector3Tuple = thigh.at(SEAT, turn);
    assert.equal(y, 850);
    assert.ok(Math.abs(Math.hypot(x, z) - 940 / (2 * Math.PI)) < 1e-3, `${turn}: ${x}, ${z}`);
  }
});

test("the thigh never crosses the plane between the two", (): void => {
  for (let place: number = -0.1; place <= 0.6; place += 0.05)
    for (const turn of TURNS) assert.ok(thigh.at(place, turn)[0] >= 0, `${place.toFixed(2)} at ${turn}`);
});

test("the thigh has its own skin from its tape on", (): void => {
  for (const place of [TAPE, 0.5, 1.5]) for (const turn of TURNS) assert.deepEqual(thigh.at(place, turn), own.at(place, turn));
});

test("the skin runs through the seat and the tape without an edge", (): void => {
  const step: number = 1e-3;
  for (const place of [SEAT, TAPE]) for (const turn of TURNS) {
    const [before, at, after]: AutoMovieVector3Tuple[] = [place - step, place, place + step].map((one) => thigh.at(one, turn));
    // The skin goes 0.4 mm along the bone in a step, and a hundredth of that is a turn of half a degree.
    assert.ok(apart(V.sub(at!, before!), V.sub(after!, at!)) < 4e-3, `${place} at ${turn}: ${apart(V.sub(at!, before!), V.sub(after!, at!))}`);
  }
});
