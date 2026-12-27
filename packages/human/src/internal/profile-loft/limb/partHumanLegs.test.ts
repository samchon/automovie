import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { clearHumanThigh } from "./clearHumanThigh";
import { partHumanLegs } from "./partHumanLegs";

const GIRTH: number = 560;
const CLEAR: number = clearHumanThigh(GIRTH);

test("one turn of the leg closes the plane at every height", (): void => {
  const at: ReturnType<typeof partHumanLegs> = partHumanLegs(GIRTH, 750, [85, 880, 0], [140, 80, 0]);
  assert.ok(Math.abs(at(750) - CLEAR) < 1e-9 && Math.abs(at(880)) < 1e-9, `${at(750)}, ${at(880)}`);
  const turn: number = AutoMovieGeometryMath.atan2(CLEAR, 130);
  for (let height: number = 80; height <= 880; height += 100) {
    // Out from the middle after the turn about the hip. The hip lies 85 aside, which leaves 85 * (1 - cos(turn)) everywhere.
    const left: number = 85 + (at(height) - 85) * AutoMovieGeometryMath.cos(turn) - (880 - height) * AutoMovieGeometryMath.sin(turn);
    assert.ok(Math.abs(left - 85 * (1 - AutoMovieGeometryMath.cos(turn))) < 1e-9, `${left} at ${height}`);
  }
});

test("the legs lie no farther apart than they close until the ankle stands under the hip", (): void => {
  // The leg leans by 0.045, so on the 130 from the hip to the tape it brings 5.85 in.
  const at: ReturnType<typeof partHumanLegs> = partHumanLegs(GIRTH, 750, [85, 880, 0], [121, 80, 0]);
  assert.ok(CLEAR > 5.85 && Math.abs(at(750) - 5.85) < 1e-9 && Math.abs(at(880)) < 1e-9, `${at(750)}, ${at(880)}`);
});

test("the plane leans no more than the leg and leaves room for the join", (): void => {
  const at: ReturnType<typeof partHumanLegs> = partHumanLegs(GIRTH, 750, [85, 880, 0], [109, 80, 0]);
  const least: number = clearHumanThigh(GIRTH, 0);
  assert.ok(Math.abs(at(750) - least) < 1e-9 && Math.abs(at(650) - least - 3) < 1e-9, `${at(750)}, ${at(650)}`);
  // Between legs that hang straight down it stands upright.
  const upright: ReturnType<typeof partHumanLegs> = partHumanLegs(GIRTH, 750, [85, 880, 0], [85, 80, 0]);
  assert.equal(upright(80), least);
});
