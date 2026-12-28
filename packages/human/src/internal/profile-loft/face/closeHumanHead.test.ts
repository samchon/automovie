import assert from "node:assert/strict";

import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import { reflectHumanPoint } from "../reflectHumanPoint";
import type { IHumanHeadBack } from "./IHumanHeadBack";
import { borderHumanJaw } from "./borderHumanJaw";
import { closeHumanHead } from "./closeHumanHead";

/** Millimetres by which the skin may miss a place without being seen. */
const SEEN: number = 1000 * HUMAN_SKIN_ACCURACY;

/** A round neck. The sections tilt progressively toward the front,
 * so the height between the root and the hollow is not affine. */
function neck(place: number, turn: number): AutoMovieVector3Tuple {
  const angle = turn * Math.PI / 180;
  return [50 * M.cos(angle), 100 * place + (turn + 90) / 180 * 12 * place * place, 50 * M.sin(angle)];
}

function head(tragion = 190) {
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
  }, back, { tragion: [50, tragion, 0], gonion: [50, 142, 0], menton, cervical, throatPlace: 1 });
  return { at: closed((point) => point), cervical, menton, reads: () => reads };
}

test("the mandibular border meets each held station and reflects horizontally at the chin", () => {
  const sites = HUMAN_HEAD_SITES.landmarks;
  for (const { place, direction } of [
    sites.gonion, sites.jawSide, sites.jawBack, sites.jawMiddle, sites.jawFront, sites.menton,
  ]) assert.equal(borderHumanJaw(direction).border, place);
  let last: number = sites.gonion.place;
  for (let i = 0; i <= 360; ++i) {
    const { place, border } = borderHumanJaw(i / 4);
    assert.ok(border <= last && border > place);
    last = border;
  }
  assert.ok(Math.abs(last - borderHumanJaw(90 - 1e-5).border) < 1e-12);
});

test("the median floor meets the actual throat once and stays on its line", () => {
  const { at, cervical, menton, reads } = head();
  const { cervical: start, menton: end } = HUMAN_HEAD_SITES.landmarks;
  const before = reads();
  const line = V.sub(menton, cervical);
  let last = -Infinity;
  for (let i = 0; i <= 40; ++i) {
    const point = at(start.place + (end.place - start.place) * i / 40, 90);
    // Both ends are measured on the skin, and no round may cut them. Half a pixel in the closest view of a face is a tenth of a
    // millimetre (`HUMAN_SKIN_ACCURACY`). Rounds of 10 and 12 mm across the median missed the line by 1.7.
    assert.ok(V.norm(V.cross(V.sub(point, cervical), V.unit(line)!)) < SEEN);
    assert.ok(point[2] > last);
    last = point[2];
    if (i === 0) assert.ok(V.norm(V.sub(point, cervical)) < SEEN);
    if (i === 40) assert.ok(V.norm(V.sub(point, menton)) < SEEN);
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

test.each([-60, -45, -30])("a hollow level with the tragion keeps the neck section at %i degrees", (turn) => {
  const { at } = head(125);
  const centre = at(1.25, turn);
  const lower = at(1.25 - 1e-7, turn);
  const higher = at(1.25 + 1e-7, turn);
  assert.ok(V.norm(V.sub(higher, centre)) < 2e-5);
  assert.ok(V.norm(V.sub(V.unit(V.sub(higher, centre))!, V.unit(V.sub(centre, lower))!)) < 1e-3);
});

test.each([50, 65])("the jaw joins a neck of half width %i and the skull with their own tangents", (radius) => {
  // The hollow lies above the jaw, so the same oblique meridian
  // reads the neck, its junction with the jaw, and the skull.
  const side = (p: number, d: number, width: number): AutoMovieVector3Tuple =>
    [width * M.cos(M.radians(d)), 100 * p, 50 * M.sin(M.radians(d))];
  const skin = closeHumanHead((p, d) => side(p, d, 70), {
    up: 210, middle: 0, square: 0, hollow: { place: 1.6, up: 160 },
    nape: (p, d) => side(p, d, radius + 10 * (p - 1.42)),
    line: () => -50, breadth: (y) => 70 + (y - 190) / 10, lean: 0.1 / 70, close: (p) => p,
  }, {
    tragion: [70, 190, 0], gonion: [60, 142, 0], menton: [0, 129, 84],
    cervical: [0, 100, 50], throatPlace: 1,
  })((p) => p);
  const jaw = skin(1.42, -45);
  assert.ok(Math.abs(jaw[0] - Math.max(60, radius) * Math.SQRT1_2) < 1e-9);
  assert.ok(Math.abs(skin(1.9, -45)[0] - 70 * Math.SQRT1_2) < 1e-9);
  for (const station of [1.42, 1.9]) {
    const here = skin(station, -45);
    const a = V.sub(here, skin(station - 1e-6, -45));
    const b = V.sub(skin(station + 1e-6, -45), here);
    assert.ok(V.norm(V.sub(V.unit(a)!, V.unit(b)!)) < 1e-3, String(station));
    if (station === 1.42) {
      // A broader neck goes on with its own lean. A clear jaw leans out along its chord to the skull, 10 mm over 48.
      // Arriving level there, it would stand out round the neck as a ring.
      const expected = (radius > 60 ? 0.1 : 10 / 48) * Math.SQRT1_2;
      assert.ok(Math.abs(b[0] / b[1] - expected) < 1e-4);
    }
  }
});

test.each([-10, 10])("the jaw clears a neck crossing its width with slope %i without a corner", (slope) => {
  const at = (width: number) => {
    const side = (p: number, d: number, x: number): AutoMovieVector3Tuple =>
      [x * M.cos(M.radians(d)), 100 * p, 50 * M.sin(M.radians(d))];
    return closeHumanHead((p, d) => side(p, d, 70), {
      up: 210, middle: 0, square: 0, hollow: { place: 1.6, up: 160 },
      nape: (p, d) => side(p, d, width + slope * (p - 1.42)),
      line: () => -50, breadth: () => 70, lean: 0, close: (p) => p,
    }, {
      tragion: [70, 190, 0], gonion: [60, 142, 0], menton: [0, 129, 84],
      cervical: [0, 100, 50], throatPlace: 1,
    })((p) => p);
  };
  const width = 60 + 0.2 * slope;
  const skin = at(width);
  const equal = at(60);
  const narrow = at(60 - 1e-6);
    const broad = at(60 + 1e-6);
  for (let i = 0; i <= 40; ++i) {
    const p = 1.02 + i / 100;
    const expected = (width + slope * (p - 1.42)) * Math.SQRT1_2;
    assert.ok(skin(p, -45)[0] >= expected - 1e-9);
    }
    // Read both sides of the angle. A jump in its common tangent
    // changes the entire meridian above it at equal widths.
    for (let i = 0; i <= 56; ++i) {
      const p = 1.02 + i / 100;
      assert.ok(V.norm(V.sub(equal(p, -45), narrow(p, -45))) < 4e-6);
      assert.ok(V.norm(V.sub(equal(p, -45), broad(p, -45))) < 4e-6);
  }
  for (const [read, p] of [[skin, 1.22], [equal, 1.42]] as const) {
    const point = read(p, -45);
    const entering = V.unit(V.sub(point, read(p - 1e-6, -45)))!;
    const leaving = V.unit(V.sub(read(p + 1e-6, -45), point))!;
      assert.ok(V.norm(V.sub(entering, leaving)) < 1e-4);
    assert.deepEqual(read(p, 225), reflectHumanPoint(point));
  }
});

test("the last neck interval keeps the incoming velocity on a curved, shared meridian", () => {
  const side = (p: number, d: number, width: number): AutoMovieVector3Tuple =>
    [width * M.cos(M.radians(d)), 100 * p, 50 * M.sin(M.radians(d))];
  const nape = (p: number, d: number) => side(p, d, 50 + 10 * p * p);
  const skin = closeHumanHead((p, d) => side(p, d, 110), {
    up: 210, middle: 0, square: 0, hollow: { place: 1.6, up: 160 },
    nape, line: () => -50, breadth: () => 105, lean: 0, close: (p) => p,
  }, {
    tragion: [105, 190, 0], gonion: [100, 142, 0], menton: [0, 129, 84],
    cervical: nape(1, 90), throatPlace: 1,
  })((p) => p);
  // The side is still following the neck while the floor already
  // runs over a shorter part of it. A cylinder would hide the turn.
  const p = 0.72 * borderHumanJaw(15).place;
  const step = 1e-7;
  const point = skin(p, 15);
  const incoming = V.scale(V.sub(point, skin(p - step, 15)), 1 / step);
  const outgoing = V.scale(V.sub(skin(p + step, 15), point), 1 / step);
  assert.ok(V.norm(V.sub(incoming, outgoing)) < 1e-3, JSON.stringify({ incoming, outgoing }));
  assert.ok(V.norm(V.sub(V.unit(incoming)!, V.unit(outgoing)!)) < 1e-5);
  assert.deepEqual(skin(p + step, 165), reflectHumanPoint(skin(p + step, 15)));
});

test.each([60, 2, 1e-9, 0])("the last neck interval stays ordered down to a jaw radius of %s", (radius) => {
  const cylinder = (p: number, d: number): AutoMovieVector3Tuple =>
    [50 * M.cos(M.radians(d)), 100 * p, 50 * M.sin(M.radians(d))];
  const cervical = cylinder(0.65, 90);
  const skin = closeHumanHead(cylinder, {
    up: 210, middle: 0, square: 0, hollow: { place: 1.6, up: 160 },
    nape: cylinder, line: () => -50, breadth: () => 50, lean: 0, close: (p) => p,
  }, {
    tragion: [50, 190, 0], gonion: [radius, 142, 0], menton: [0, 129, 50],
    cervical, throatPlace: 0.65,
  })((p) => p);
  // The throat fixes the end. The shrinking radius leaves less and
  // less rise available for the transition and finally none at all.
  let last = skin(0.72, 90)[1];
  for (let i = 1; i <= 64; ++i) {
    const next = skin(0.72 + 0.28 * i / 64, 90)[1];
    assert.ok(next >= last && next <= cervical[1], JSON.stringify({ radius, i, last, next }));
    last = next;
  }
  assert.equal(last, cervical[1]);
});

test("a tilted circular neck keeps its radius between columns of different bearings", () => {
  const { place, border } = borderHumanJaw(45);
  const at = closeHumanHead(
    (p, d) => [50 * M.cos(M.radians(d + 20)), 100 * p, 50 * M.sin(M.radians(d + 20))],
    {
      up: 210, middle: 0, square: 0, hollow: { up: 125, place: 1.25 },
      breadth: () => 50, lean: 0, line: () => -50, close: (point) => point, nape: neck,
    },
    {
      tragion: [50, 190, 0], gonion: [50, 142, 0], menton: [0, 129, 84],
      cervical: neck(1, 90), throatPlace: 1,
    },
  )((point) => point);
  // Halfway across the floor neither corner's tangent reaches the
  // other. The straight chord would miss the radius by 0.76 mm.
  const [x, , z] = at((place + border) / 2, 45);
  assert.ok(Math.abs(M.hypot(x, z) - 50) < 1e-9);
  assert.ok(M.atan2(z, x) > M.radians(45) && M.atan2(z, x) < M.radians(65));
  for (const station of [place, border]) {
    const here = at(station, 45);
    const lower = V.unit(V.sub(here, at(station - 1e-6, 45)))!;
    const upper = V.unit(V.sub(at(station + 1e-6, 45), here))!;
    assert.ok(V.norm(V.sub(lower, upper)) < 1e-3);
  }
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

test("closeHumanHead reuses row side samples and rear meridian anchors instead of rereading them", () => {
  let sideReads = 0;
  let leaveReads = 0;
  let hollowReads = 0;
  let tiltedNeckReads = 0;
  const hollowPlace = 1.25 * 125 / neck(1.25, -45)[1];
  const back: IHumanHeadBack = {
    up: 210, middle: 0, square: 0, hollow: { place: 1.25, up: 125 },
    nape: (place, turn) => {
      if (turn === -45 && Math.abs(place - hollowPlace) < 1e-9) ++hollowReads;
      if (turn === 45) ++tiltedNeckReads;
      return neck(place, turn);
    },
    line: () => -50, breadth: () => 50, lean: 0, close: (point) => point,
  };
  const leavePlace = 0.72 * HUMAN_HEAD_SITES.landmarks.gonion.place;
  const cervical = neck(1, 90);
  const closed = closeHumanHead((place, turn) => {
    if (turn === 0 && Math.abs(place - 1.8) < 1e-9) ++sideReads;
    if (turn === -45 && Math.abs(place - leavePlace) < 1e-9) ++leaveReads;
    const [x, , z] = neck(place, turn);
    return [x, 100 * place, z * 84 / 50];
  }, back, { tragion: [50, 190, 0], gonion: [50, 142, 0], menton: [0, 129, 84], cervical, throatPlace: 1 });
  const skin = closed((point) => point);

  // Querying a row of 20 directions at place = 1.8 reads skin(1.8, 0) once, not 20+ times.
  for (let i = 0; i < 20; ++i) skin(1.8, i * 2);
  assert.equal(sideReads, 1);

  // Querying 16 heights on meridian -45 above and below the hollow caches both anchors once
  // (plus one initial slope sample at the hollow on the first height above it, vs 17+ without caching).
  hollowReads = 0;
  leaveReads = 0;
  for (let i = 1; i <= 16; ++i) skin(1.25 + i * 0.03, -45);
  for (let i = 1; i <= 16; ++i) skin(1.0 + i * 0.01, -45);
  assert.ok(hollowReads <= 2, `expected <= 2 hollowReads, got ${hollowReads}`);
  assert.equal(leaveReads, 1);

  // Preparing a tilted-neck floor at 0.01 mm tolerance bounds neck root-search reads.
  tiltedNeckReads = 0;
  skin(1.3, 45);
  assert.ok(tiltedNeckReads <= 16, `expected <= 16 tilted-neck reads, got ${tiltedNeckReads}`);
});
