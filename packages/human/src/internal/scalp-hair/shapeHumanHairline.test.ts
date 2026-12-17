import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { shapeHumanHairline } from "./shapeHumanHairline";

const DEGREE: number = Math.PI / 180;

function round(azimuth: number): number {
  return (70 - 32 * Math.cos(azimuth)) * DEGREE;
}

/** Rise of a line above the round one at an azimuth, on a head of unit height. */
function rise(line: (azimuth: number) => number, azimuth: number): number {
  return Math.cos(line(azimuth)) - Math.cos(round(azimuth));
}

test("a bell raises the midline by its measured two centimetres on any head", (): void => {
  for (const height of [0.11, 0.14]) {
    const bell: (azimuth: number) => number = shapeHumanHairline("bellShaped", round, height);
    assert.ok(nclose(height * rise(bell, 0), 0.02, 1e-12));
    // The midline point is raised alone. The temples keep the round line.
    assert.ok(height * rise(bell, 60 * DEGREE) < 1e-4);
  }
});

test("an M recedes at both temples, keeps its midline and leaves the nape alone", (): void => {
  const line: (azimuth: number) => number = shapeHumanHairline("mShaped", round, 0.12);
  const rises: number[] = Array.from({ length: 91 }, (_: unknown, i: number): number => rise(line, i * DEGREE));
  const peak: number = rises.indexOf(Math.max(...rises));
  // The deepest recession sits where the round line is about 0.55 of the
  // half breadth to the side, short of the lateral axis.
  assert.ok(peak > 30 && peak < 70);
  assert.ok(rises[peak]! >= 0.11 && rises[peak]! <= 0.16);
  assert.ok(rises[0]! < 0.001);
  for (const azimuth of [150, 180])
    assert.ok(nclose(rise(line, azimuth * DEGREE), 0, 1e-12));
  for (const azimuth of [20, 45, 80])
    assert.ok(nclose(line(-azimuth * DEGREE), line(azimuth * DEGREE), 1e-12));
  assert.equal(shapeHumanHairline("round", round, 0.12), round);
});
