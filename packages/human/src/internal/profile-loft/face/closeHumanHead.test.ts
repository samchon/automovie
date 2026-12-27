import assert from "node:assert/strict";

import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanHeadBack } from "./IHumanHeadBack";
import { borderHumanJaw } from "./borderHumanJaw";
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

test("a curved neck and cheek meet their rounds tangentially on each fitted meridian", () => {
  let sections = 0;
  const close = closeHumanHead(
    (p) => [60, 100 * p, 65 + 100 * (p - 1.4) * (p - 1.4)],
    {
      up: 210, middle: 0, square: 0, hollow: { up: 125, place: 1.25 },
      breadth: () => 70, lean: 0, line: () => -45, close: (point) => point,
      nape: (p, d) => {
        if (d === -45 && p < 1.25) ++sections;
        return [40 + 20 * (p - 1) * (p - 1), 100 * p, d / 2 + 25 * (p - 1.25)];
      },
    },
    {
      tragion: [70, 200, 0], gonion: [60, 142, 20],
      menton: [0, 129, 75], cervical: [0, 100, 45], throatPlace: 1,
    },
  );
  let reads = 0;
  const fit = (shift: number) => close(([x, y, z]) => {
    ++reads;
    return [x, y, z + shift];
  });
  const skin = fit(0);
  const { place, border } = borderHumanJaw(45);
  const mid = (place + border) / 2;
  const point = skin(mid, 45);
  const prepared = reads;
  assert.ok(prepared > 0);
  for (const count of [8, 16])
    for (let i = 0; i < count; ++i) {
      const p = place + (border - place) * i / count;
      assert.deepEqual(skin(p, 135), reflectHumanPoint(skin(p, 45)));
    }
  assert.equal(reads, prepared);
  assert.ok(skin(mid, 46)[2] !== point[2]);
  assert.equal(reads, 2 * prepared);
  assert.ok(fit(1)(mid, 45)[2] > point[2]);
  assert.equal(reads, 3 * prepared);
  assert.deepEqual(skin(mid, 45), point);

  // The back of this neck moves forward by 25 mm per 100 mm of rise.
  // The first micron above the hollow must have that same inclination.
  const hollow = skin(1.25, -45);
  const earlier = sections;
  const above = skin(1.25001, -45);
  for (let i = 1; i <= 16; ++i) {
    const p = 1.25 + i / 100;
    assert.deepEqual(skin(p, 225), reflectHumanPoint(skin(p, -45)));
  }
  assert.equal(sections - earlier, 1);
  assert.ok(Math.abs((above[2] - hollow[2]) / (above[1] - hollow[1]) - 0.25) < 0.001);

  // At 100 mm per station, these secants span a tenth of a micron.
  // Even at a 1 mm radius their directions differ by under 0.001 radian.
  for (const at of [place, border]) {
    const here = skin(at, 45);
    const a = V.unit(V.sub(here, skin(at - 1e-6, 45)))!;
    const b = V.unit(V.sub(skin(at + 1e-6, 45), here))!;
    assert.ok(V.norm(V.sub(a, b)) < 0.001);
  }
});
