import assert from "node:assert/strict";

import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanHeadBack } from "./IHumanHeadBack";
import { closeHumanHead } from "./closeHumanHead";

/** A round neck. The sections tilt progressively toward the front,
 * so the height between the root and the hollow is not affine. */
function neck(place: number, turn: number): AutoMovieVector3Tuple {
  const angle = turn * Math.PI / 180;
  return [50 * M.cos(angle), 100 * place + (turn + 90) / 180 * 12 * place * place, 50 * M.sin(angle)];
}

function head() {
  let reads = 0;
  const back: IHumanHeadBack = {
    up: 210, middle: 0, square: 0, hollow: { place: 1.25, up: 125 },
    nape: (place, turn) => (++reads, neck(place, turn)),
    line: () => -50, breadth: () => 50, lean: 0, close: (point) => point,
  };
  const cervical = neck(1, 90);
  const menton: AutoMovieVector3Tuple = [0, 129, 84];
  const closed = closeHumanHead((place, turn) => {
    const [x, , z] = neck(place, turn);
    return [x, 100 * place, z * 84 / 50];
  }, back, { tragion: [50, 190, 0], gonion: [50, 142, 0], menton, cervical, throatPlace: 1 });
  return { at: closed((point) => point), cervical, menton, reads: () => reads };
}

test("the median floor meets the actual throat once and stays on its line", () => {
  const { at, cervical, menton, reads } = head();
  const { cervical: start, menton: end } = HUMAN_HEAD_SITES.landmarks;
  const before = reads();
  const line = V.sub(menton, cervical);
  let last = -Infinity;
  for (let i = 0; i <= 40; ++i) {
    const point = at(start.place + (end.place - start.place) * i / 40, 90);
    assert.ok(V.norm(V.cross(V.sub(point, cervical), line)) < 1e-9);
    assert.ok(point[2] > last);
    last = point[2];
    if (i === 0) assert.ok(V.norm(V.sub(point, cervical)) < 1e-10);
    if (i === 40) assert.ok(V.norm(V.sub(point, menton)) < 1e-10);
  }
  // Each query places the throat once. Only its endpoint also reads
  // the rising neck. No inverse search per sample or projected midline.
  assert.ok(reads() - before <= 42);
});

test.each([-60, -45, -30])("the same section meets both sides of the nape hollow at %i degrees", (turn) => {
  const { at } = head();
  const lower = at(1.25, turn);
  const above = at(1.25 + 1e-7, turn);
  // The input rises by 10 micrometres per 0.0001 station. An
  // infinitesimal step must not acquire the tilt of an entire row.
  assert.ok(V.norm(V.sub(above, lower)) < 2e-5, JSON.stringify({ lower, above }));
  assert.deepEqual(at(1.25, 180 - turn), [-lower[0], lower[1], lower[2]]);
});
