import assert from "node:assert/strict";

import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_HEAD_FORM } from "../limb/HUMAN_HEAD_FORM";
import { closeHumanHead } from "./closeHumanHead";
import { layHumanSkull } from "./layHumanSkull";

test("the measured hollow stops a sloping nape on both sides of the join", () => {
  const neck = {
    at(place: number, turn: number): AutoMovieVector3Tuple {
      const angle = M.radians(turn);
      return [50 * M.cos(angle), 100 * place, 50 * M.sin(angle) - 38 + 12 * place];
    },
  };
  const tragion: AutoMovieVector3Tuple = [65, 190, 0];
  const draw = (ahead?: number) => layHumanSkull(
    HUMAN_HEAD_FORM, [[0, 0, 0], [0, 100, 0], [0, 200, 0], [0, 300, 0]],
    [0, 210, 100], 310, { length: 200, cephalicIndex: 80, circumference: 560 },
    neck, "female", ahead === undefined ? {} : { ahead, up: 125 }, tragion, undefined,
  ).back;
  const plain = draw();
  const back = draw(-72);
  const skin = closeHumanHead(neck.at, back, {
    tragion, gonion: [50, 142, 0], menton: [0, 129, 84], cervical: neck.at(1, 90), throatPlace: 1,
  })((p) => p);
  for (const p of [0.5, 0.75, 1, 1.25]) {
    assert.deepEqual(plain.nape(p, -90), neck.at(p, -90));
    assert.deepEqual(back.nape(p, 0), neck.at(p, 0));
  }
  const at = (p: number) => skin(p, -90)[2];
  assert.ok(Math.abs(at(1.25) + 72) < 1e-9);
  for (let i = 1; i <= 75; ++i) {
    const p = 0.5 + i / 100;
    assert.ok(at(p) > at(p - 0.01));
  }
  // A 0.001 mm step resolves a stationary tangent to 0.001 mm/mm
  // even for a radius as small as a millimetre.
  for (const sign of [-1, 1]) {
    const drop = at(1.25) - at(1.25 + sign * 1e-5);
    assert.ok(drop >= 0 && drop < 1e-6, String(drop));
  }
});
