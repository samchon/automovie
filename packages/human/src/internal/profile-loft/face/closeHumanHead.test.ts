import assert from "node:assert/strict";

import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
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
  return [50 * AutoMovieGeometryMath.cos(angle), 100 * place + (turn + 90) / 180 * 12 * place * place, 50 * AutoMovieGeometryMath.sin(angle)];
}

function head(tragion = 190, observe?: (turn: number) => void) {
  let reads = 0;
  let sections = 0;
  let anchors = 0;
  const back: IHumanHeadBack = {
    up: 210, middle: 0, square: 0, hollow: { place: 1.25, up: 125 },
    nape: (place, turn) => {
      observe?.(turn);
      ++reads;
      return neck(place, turn);
    },
    line: () => -50, breadth: () => 50, lean: 0, close: (point) => point,
  };
  const cervical = neck(1, 90);
  const menton: AutoMovieVector3Tuple = [0, 129, 84];
  const closed = closeHumanHead((place, turn) => {
    ++sections;
    if (turn === 0 && place === HUMAN_HEAD_SITES.landmarks.gonion.place) ++anchors;
    const [x, , z] = neck(place, turn);
    return [x, 100 * place, z * 84 / 50];
  }, back, { tragion: [50, tragion, 0], gonion: [50, 142, 0], menton, cervical, throatPlace: 1 });
  return { closed, at: closed((point) => point), cervical, menton, reads: () => reads, anchors: () => anchors, sections: () => sections };
}

test.each([8, 16])("a posterior drawing carries the original heights of %i tilted samples", (n) => {
  const fit = head();
  const raw = fit.closed();
  const shift = (point: AutoMovieVector3Tuple) => AutoMovieGeometrySolidVector.add(point, [1, 2, -1]);
  const moved = fit.closed(shift);
  const reference = head().closed(shift);
  for (const turn of [-70, -35]) {
    // The first query may need the departure height on this meridian.
    moved(1.5, turn);
    for (let i = 0; i < n; ++i) {
      const place = 1.1 + i / n;
      const sample = raw(place, turn);
      const before = fit.sections();
      assert.deepEqual(moved(place, turn, sample), reference(place, turn));
      assert.equal(fit.sections(), before);
      // An independently supplied tuple has no original station reading.
      assert.deepEqual(moved(place, turn, [...sample]), reference(place, turn));
      assert.equal(fit.sections(), before + 1);
    }
  }
});

test("only the latest posterior reading on this head and bearing follows a drawing", () => {
  const fit = head();
  const raw = fit.closed();
  const shift = (point: AutoMovieVector3Tuple) => AutoMovieGeometrySolidVector.add(point, [1, 2, -1]);
  const moved = fit.closed(shift);
  const other = head();
  const reference = other.closed(shift);
  const turn = -60;
  const place = 1.5;
  const expected = reference(place, turn);
  moved(place, turn);
  const earlier = raw(place, turn);
  const current = raw(place + 0.1, turn);
  raw(place, -54);
  const before = fit.sections();
  assert.deepEqual(moved(place + 0.1, turn, current), reference(place + 0.1, turn));
  assert.equal(fit.sections(), before);
  assert.deepEqual(moved(place, turn, earlier), expected);
  assert.equal(fit.sections(), before + 1);
  const fresh = other.sections();
  assert.deepEqual(reference(place + 0.1, turn, current), reference(place + 0.1, turn));
  assert.equal(other.sections(), fresh + 2);
});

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

test.each([8, 16])("the two sides of the ramus blend read one neck point on each of %i rows", (n) => {
  const { at, reads } = head();
  const before = reads();
  for (let i = 0; i < n; ++i) {
    const place = 0.5 + 0.4 * i / n;
    const turn = -15;
    const high = neck(1.25, turn)[1];
    const expected = neck(1.25 * (100 * place) / high, turn);
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(at(place, turn), expected)) < 1e-10);
  }
  assert.equal(reads() - before, n);
});

test("a cheek above the jaw round needs no neck samples on a fresh meridian", () => {
  const { at, reads } = head();
  for (const n of [8, 16]) {
    const start = reads();
    for (let i = 0; i < n; ++i) {
      const direction = 84 + i / n;
      const [x, , z] = neck(1.61, direction);
      assert.deepEqual(at(1.61, direction), [x, 161, z * 84 / 50]);
    }
    assert.equal(reads() - start, 0);
    at(1.15, 84 + 1 / n);
    assert.ok(reads() > start);
  }
});

test("the ramus above the angle uses the side outline without sampling the lower neck", () => {
  const { at, reads } = head();
  for (const count of [8, 16]) {
    const before = reads();
    for (let i = 0; i < count; ++i) {
      const place = 1.45 + i / (6 * count);
      assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(at(place, 0), [50, 100 * place, 0])) < 1e-10);
    }
    assert.equal(reads(), before);
  }
});

test.each([16, 32])("the ramus above the angle reuses the measured side anchor for %i rows", (count) => {
  const { closed, reads, anchors } = head();
  const { gonion, zygion } = HUMAN_HEAD_SITES.landmarks;
  const height = (zygion.place - gonion.place) / 2;
  const initial = reads();
  const costs = [anchors()];
  for (const shift of [2, -1, 2]) {
    let calls = 0;
    const moved = closed(([x, y, z]) => {
      ++calls;
      return [x + shift, y, z];
    });
    assert.equal(calls, 0);
    for (let i = 1; i <= count; ++i) {
      const share = i / (count + 1);
      const place = gonion.place + height * share;
      const rest = 1 - share;
      const x = 50 + shift * (1 + 2 * share) * (rest * rest);
      assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(moved(place, 0), [x, 100 * place, 0])) < 1e-10);
    }
    costs.push(anchors(), reads() - initial, calls);
  }
  // One side sample at setup. A new fit reads the field once at
  // that anchor without touching the lower neck or the form there.
  assert.deepEqual(costs, [1, 1, 0, 1, 1, 0, 1, 1, 0, 1]);
});

test.each([8, 16])("the side above the jaw keeps its own %i sections between the held ends", (count) => {
  const { gonion, jawSide, zygion, eurion } = HUMAN_HEAD_SITES.landmarks;
  const { at, closed } = head();
  const middle = (gonion.place + zygion.place) / 2;
  const shift: AutoMovieVector3Tuple = [2, -3, 1];
  let calls = 0;
  const moved = closed((point) => {
    ++calls;
    return AutoMovieGeometrySolidVector.add(point, shift);
  });
  const errors: number[] = [];
  for (let i = 0; i < count; ++i) {
    const place = middle + (zygion.place - middle) * (i + 0.5) / count;
    const turn = jawSide.direction * (i + 0.5) / count;
    const point = at(place, turn);
    errors.push(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(moved(place, turn), point)));
    errors.push(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(moved(place, 180 - turn), reflectHumanPoint(point))));
  }
  const spent = calls;
  // The arch and the upper side still follow a measured displacement.
  for (const { place, direction } of [zygion, eurion])
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(moved(place, direction), AutoMovieGeometrySolidVector.add(at(place, direction), shift))) < 1e-9);
  assert.ok(spent === 0 && Math.max(...errors) < 1e-9, JSON.stringify({ spent, errors }));
});

test("the median floor and neck meet a single tangent round at the virtual cervical point", () => {
  const { at, cervical, menton, reads } = head();
  const { cervical: start, menton: end } = HUMAN_HEAD_SITES.landmarks;
  const skin = (p: number) => at(p, 90);
  const before = reads();
  const floor = Array.from({ length: 41 }, (_, i) => skin(start.place + (end.place - start.place) * i / 40));
  // Keep the original query budget. The neck tangent is prepared once.
  assert.ok(reads() - before <= 42);
  assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(floor[40]!, menton)) < SEEN);

  // Intersect the fixture's vertical neck and inclined floor, each
  // offset by the design radius (10 mm at 106 mm jaw breadth).
  const radius = 10 * 100 / 106;
  const way = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(menton, cervical))!;
  const centre: AutoMovieVector3Tuple = [
    0, cervical[1] - radius * (1 - way[1]) / way[2], cervical[2] + radius,
  ];
  const neckEnd = (p: number) => skin(p)[1] - centre[1];
  const floorStart = (p: number) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(skin(p), centre), way);
  const low = AutoMovieGeometryMath.bracketedRoot(neckEnd, 0.72, start.place, 1e-9);
  const high = AutoMovieGeometryMath.bracketedRoot(floorStart, start.place, end.place, 1e-9);
  for (const [p, tangent] of [[low, [0, 1, 0]], [high, way]] as const) {
    const point = skin(p);
    assert.ok(Math.abs(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, centre)) - radius) < SEEN);
    for (const h of [-1e-6, 1e-6]) {
      const slope = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(skin(p + h), point), 1 / h))!;
      assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(slope, tangent)) < 1e-3);
    }
  }
  const lower = Array.from({ length: 40 }, (_, i) => skin(0.72 + (start.place - 0.72) * i / 40));
  const line = [...lower, ...floor];
  for (const [i, point] of line.entries()) {
    const from = AutoMovieGeometrySolidVector.sub(point, centre);
    if (from[1] <= 0) assert.ok(Math.abs(point[2] - cervical[2]) < SEEN);
    else if (AutoMovieGeometrySolidVector.dot(from, way) >= 0) assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(point, cervical), way)) < SEEN);
    else assert.ok(Math.abs(AutoMovieGeometrySolidVector.norm(from) - radius) < SEEN);
    if (!i) continue;
    const last = line[i - 1]!;
    assert.ok(point[1] > last[1] && point[2] >= last[2]);
    if (i > lower.length) assert.ok(point[2] > last[2]);
  }
});

test.each([0.5, 1])("the fitted chin with forward slope %s leaves the floor tangentially up to the midline", (slope) => {
  const { closed, menton } = head();
  const at = closed(([x, y, z]) => [x, y, z + slope * Math.max(0, y - menton[1])]);
  const end = HUMAN_HEAD_SITES.landmarks.menton.place;
  assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(at(end, 90), menton)) < SEEN);
  for (const turn of [88, 89, 90]) {
    const { border } = borderHumanJaw(turn);
    const sample = (place: number) => at(place, turn);
    const contact = 1.38;
    const ahead = 84 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(turn)) + slope * (100 * contact - menton[1]);
    assert.ok(Math.abs(sample(contact)[2] - ahead) < SEEN);
    for (const place of [border, contact]) {
      const point = sample(place);
      const before = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(point, sample(place - 1e-6)))!;
      const after = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(sample(place + 1e-6), point))!;
      assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(before, after)) < 1e-3, JSON.stringify({ turn, place, before, after }));
    }
    let previous = sample(border);
    for (let i = 1; i <= 32; ++i) {
      const point = sample(border + (contact - border) * i / 32);
      assert.ok(point[1] > previous[1] && point[2] > previous[2]);
      previous = point;
    }
  }
});

test.each([-60, -45, -30])("the same section meets both sides of the nape hollow at %i degrees", (turn) => {
  const { at } = head();
  const lower = at(1.25, turn);
  const above = at(1.25 + 1e-7, turn);
  // The input rises by 10 micrometres per 0.0001 station. An
  // infinitesimal step must not acquire the tilt of an entire row.
  assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(above, lower)) < 2e-5, JSON.stringify({ lower, above }));
  assert.deepEqual(at(1.25, 180 - turn), [-lower[0], lower[1], lower[2]]);
});

test.each([-60, -45, -30])("a hollow level with the tragion keeps the neck section at %i degrees", (turn) => {
  const { at } = head(125);
  const centre = at(1.25, turn);
  const lower = at(1.25 - 1e-7, turn);
  const higher = at(1.25 + 1e-7, turn);
  assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(higher, centre)) < 2e-5);
  assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(higher, centre))!, AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(centre, lower))!)) < 1e-3);
});

test.each([50, 65])("the jaw joins a neck of half width %i and the skull with their own tangents", (radius) => {
  // The hollow lies above the jaw, so the same oblique meridian
  // reads the neck, its junction with the jaw, and the skull.
  const side = (p: number, d: number, width: number): AutoMovieVector3Tuple =>
    [width * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(d)), 100 * p, 50 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(d))];
  const skin = closeHumanHead((p, d) => side(p, d, 70), {
    up: 210, middle: 0, square: 0, hollow: { place: 1.6, up: 160 },
    nape: (p, d) => side(p, d, radius + 10 * (p - 1.42)),
    line: () => -50, breadth: (y) => 70 + (y - 190) / 10, lean: 0.1 / 70, close: (p) => p,
  }, {
    tragion: [70, 190, 0], gonion: [60, 142, 0], menton: [0, 129, 84],
    cervical: [0, 100, 50], throatPlace: 1,
  })((p) => p);
  // Across the side the floor shares progressively more of the
  // mandibular breadth. The upper and lower tangents still meet
  // on the row through the angle, including between held bearings.
  const { gonion, jawSide } = HUMAN_HEAD_SITES.landmarks;
  const jumps = [];
  for (let i = 1; i <= 8; ++i) {
    const turn = jawSide.direction * i / 8;
    const p = gonion.place;
    const point = skin(p, turn);
    const before = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(point, skin(p - 1e-6, turn)))!;
    const after = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(skin(p + 1e-6, turn), point))!;
    const jump = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(before, after));
    if (!(jump < 1e-3)) jumps.push({ turn, point, before, after, jump });
    assert.deepEqual(skin(p, 180 - turn), reflectHumanPoint(point));
  }
  assert.deepEqual(jumps, []);
  const jaw = skin(1.42, -45);
  assert.ok(Math.abs(jaw[0] - Math.max(60, radius) * Math.SQRT1_2) < 1e-9);
  assert.ok(Math.abs(skin(1.9, -45)[0] - 70 * Math.SQRT1_2) < 1e-9);
  for (const station of [1.42, 1.9]) {
    const here = skin(station, -45);
    const a = AutoMovieGeometrySolidVector.sub(here, skin(station - 1e-6, -45));
    const b = AutoMovieGeometrySolidVector.sub(skin(station + 1e-6, -45), here);
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.unit(a)!, AutoMovieGeometrySolidVector.unit(b)!)) < 1e-3, String(station));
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
      [x * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(d)), 100 * p, 50 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(d))];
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
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(equal(p, -45), narrow(p, -45))) < 4e-6);
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(equal(p, -45), broad(p, -45))) < 4e-6);
  }
  for (const [read, p] of [[skin, 1.22], [equal, 1.42]] as const) {
    const point = read(p, -45);
    const entering = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(point, read(p - 1e-6, -45)))!;
    const leaving = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(read(p + 1e-6, -45), point))!;
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(entering, leaving)) < 1e-4);
    assert.deepEqual(read(p, 225), reflectHumanPoint(point));
  }
});

test("the last neck interval keeps the incoming velocity on a curved, shared meridian", () => {
  const side = (p: number, d: number, width: number): AutoMovieVector3Tuple =>
    [width * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(d)), 100 * p, 50 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(d))];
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
  // Below either departure these are the very same skin.
  // A chord between distinct stations of the parabola lies
  // strictly outside it, even with equal incoming velocities.
  for (const count of [16, 32]) for (let i = 1; i <= count; ++i) {
    const sample = skin(p * i / count, 15);
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(sample, nape(sample[1] / 100, 15))) < 1e-9, JSON.stringify(sample));
  }
  const incoming = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(point, skin(p - step, 15)), 1 / step);
  const outgoing = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(skin(p + step, 15), point), 1 / step);
  assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(incoming, outgoing)) < 1e-3, JSON.stringify({ incoming, outgoing }));
  assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(AutoMovieGeometrySolidVector.unit(incoming)!, AutoMovieGeometrySolidVector.unit(outgoing)!)) < 1e-5);
  assert.deepEqual(skin(p + step, 165), reflectHumanPoint(skin(p + step, 15)));
});

test.each([60, 2, 1e-9, 0])("the last neck interval stays ordered down to a jaw radius of %s", (radius) => {
  const cylinder = (p: number, d: number): AutoMovieVector3Tuple =>
    [50 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(d)), 100 * p, 50 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(d))];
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
    (p, d) => [50 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(d + 20)), 100 * p, 50 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(d + 20))],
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
  assert.ok(Math.abs(AutoMovieGeometryMath.hypot(x, z) - 50) < 1e-9);
  assert.ok(AutoMovieGeometryMath.atan2(z, x) > AutoMovieGeometryMath.radians(45) && AutoMovieGeometryMath.atan2(z, x) < AutoMovieGeometryMath.radians(65));
  for (const station of [place, border]) {
    const here = at(station, 45);
    const lower = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(here, at(station - 1e-6, 45)))!;
    const upper = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(at(station + 1e-6, 45), here))!;
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(lower, upper)) < 1e-3);
  }
});

test("an outgoing jaw chord retains its bearing without repeated neck or cheek reads", () => {
  const { place, border } = borderHumanJaw(45);
  let reads = 0;
  const polar = (r: number, p: number, d: number): AutoMovieVector3Tuple =>
    [r * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(d)), 100 * p, r * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(d))];
  const at = closeHumanHead(
    (p, d) => {
      ++reads;
      return polar(90, p, d + 20);
    },
    {
      up: 210, middle: 0, square: 0, hollow: { up: 125, place: 1.25 },
      breadth: () => 90, lean: 0, line: () => -50, close: (point) => point,
      nape: (p, d) => {
        ++reads;
        return neck(p, d);
      },
    },
    {
      tragion: [90, 190, 0], gonion: [50, 142, 0], menton: [0, 129, 90],
      cervical: neck(1, 90), throatPlace: 1,
    },
  )((point) => point);
  // The jaw projects beyond the tangent at the neck. Its floor
  // never needs to bow out to avoid cutting through the neck.
  const start = polar(50, 0, 45);
  const along = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(polar(90, 0, 65), start))!;
  assert.ok(AutoMovieGeometrySolidVector.dot(along, start) > 0);
  at((place + border) / 2, 45);
  const prepared = reads;
  for (const count of [8, 16]) {
    for (let i = 0; i < count; ++i) {
      const point = at(place + (border - place) * (0.45 + 0.1 * i / count), 45);
      const miss = AutoMovieGeometrySolidVector.cross(along, AutoMovieGeometrySolidVector.sub(point, start))[1];
      assert.ok(Math.abs(miss) < 1e-9, JSON.stringify({ point, miss }));
    }
    assert.equal(reads, prepared);
  }
});

test("a curved neck and cheek meet their rounds tangentially on each fitted meridian", () => {
  let sections = 0;
  let front = 0;
  const close = closeHumanHead(
    (p) => [60, 100 * p, 65 + 100 * (p - 1.4) * (p - 1.4)],
    {
      up: 210, middle: 0, square: 0, hollow: { up: 125, place: 1.25 },
      breadth: () => 70, lean: 0, line: () => -45, close: (point) => point,
      nape: (p, d) => {
        if (d === -45 && p < 1.25) ++sections;
          if (d >= 45 && d < 66) ++front;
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

  // Height is affine on this curved neck. Each fresh meridian
  // needs at most two bracket ends and one crossing, then two
  // samples for the chord and tangent below it. The reflected
  // floor reuses the same contacts.
  for (const n of [8, 16]) {
    const fresh = fit(0);
    const reference = Array.from({ length: n }, (_, i) => {
      const turn = 45 + i;
      const { place, border } = borderHumanJaw(turn);
      return skin((place + border) / 2, turn);
    });
    front = 0;
    for (let i = 0; i < n; ++i) {
      const turn = 45 + i;
      const { place, border } = borderHumanJaw(turn);
      const middle = (place + border) / 2;
      assert.deepEqual(fresh(middle, 180 - turn), reflectHumanPoint(fresh(middle, turn)));
      assert.deepEqual(fresh(middle, turn), reference[i]);
    }
    assert.ok(front <= 5 * n, JSON.stringify({ front, n }));
  }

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
    const a = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(here, skin(at - 1e-6, 45)))!;
    const b = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(skin(at + 1e-6, 45), here))!;
    assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(a, b)) < 0.001);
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

test.each([8, 16])("the nape tangent shares its contact with the section on %i bearings", (count) => {
  // Neither the station net at 15 degrees nor the side anchor uses
  // these intervening bearings. Include all setup reads on them.
  const turns = Array.from({ length: count }, (_, i) => -54 + i * 0.5);
  let calls = 0;
  const { closed } = head(190, (turn) => {
    if (turn > -60 && turn < -45) ++calls;
  });
  const costs = [calls];
  for (const change of [2, -1]) {
    const map = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [x + change, y, z];
    const fitted = closed(map);
    for (const turn of turns) {
      const cold = head().closed(map);
      for (const place of [1.4, 1.75, 1.3]) {
        const expected = cold(place, turn);
        assert.deepEqual(fitted(place, turn), expected);
        assert.deepEqual(fitted(place, 180 - turn), reflectHumanPoint(expected));
      }
    }
    costs.push(calls);
  }
  // The finite difference needs the contact and one point below.
  // The section of a second fit starts from that same neck.
  const before = calls;
  for (const turn of [-53.875, -49.625, -53.875])
    assert.deepEqual(closed((p) => p)(1.6, turn), head().at(1.6, turn));
  costs.push(calls - before);
  assert.deepEqual(costs, [0, 2 * count, 2 * count, 6]);
});

test.each([8, 16])("the back above the ear keeps %i fresh meridians independent of the hollow", (count) => {
  const { at, reads } = head();
  const start = reads();
  for (let i = 0; i < count; ++i) {
    const angle = -70 + 20 * i / count;
    const [x, y, z] = at(2, angle);
    assert.equal(y, 200);
    assert.ok(x > 0 && z < 0);
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(x, z) - 50) < SEEN);
  }
  const spent = reads() - start;
  at(1.5, -57.1);
  assert.ok(reads() > start + spent);
  assert.equal(spent, 0);
});

test.each([8, 16])("a facial displacement leaves the measured nape fixed on %i posterior meridians", (count) => {
  // The fixed neck ends at the hollow. A constant displacement of
  // the skull starts there with zero slope and reaches the ear with
  // zero slope. At equal distances from those ends its contributions
  // sum to the whole displacement.
  const { at, closed } = head();
  const issues = [];
  for (const change of [3, -2, 3]) {
    let calls = 0;
    const shift: AutoMovieVector3Tuple = [change, 0, -change / 2];
    const moved = closed((point) => {
      ++calls;
      return AutoMovieGeometrySolidVector.add(point, shift);
    });
    assert.equal(calls, 0);
    let worst = 0;
    for (let i = 0; i < count; ++i) {
      const turn = -75 + 45 * i / count;
      const delta = (place: number) => AutoMovieGeometrySolidVector.sub(moved(place, turn), at(place, turn));
      const before = calls;
      const neck = delta(1.15);
      const hollow = delta(1.25);
      const used = calls - before;
      const start = delta(1.25 + 1e-6);
      const end = delta(1.9 - 1e-6);
      const ear = delta(1.9);
      const middle = AutoMovieGeometrySolidVector.add(delta(1.4), delta(1.75));
      worst = Math.max(worst, AutoMovieGeometrySolidVector.norm(neck), AutoMovieGeometrySolidVector.norm(hollow), AutoMovieGeometrySolidVector.norm(start),
        AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(end, shift)), AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(ear, shift)), AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(middle, shift)));
      if (used) issues.push({ turn, used, neck, hollow });
    }
    // A 0.0001 mm step with zero end slope changes the offset only
    // to second order. Each of the five interior and ear queries
    // needs at most one read of the moving field.
    if (worst > 1e-8 || calls > 5 * count) issues.push({ change, calls, worst });
  }
  assert.equal(issues.length, 0, JSON.stringify(issues.slice(0, 3)));
});

test.each([16, 32])("one border displacement carries %i points to the fixed middle of the ramus", (count) => {
  const { gonion, zygion } = HUMAN_HEAD_SITES.landmarks;
  const { closed, at } = head();
  const low = gonion.place;
  const high = (low + zygion.place) / 2;
  // With fixed positions and zero slopes at both ends, the cubic
  // minimizing the integral of squared bending has repeated controls.
  // The interior of the fitting field itself need not be that cubic.
  const start = at(low, 0);
  const issues = [];
  for (const amount of [2, -1, 2]) {
    let reads = 0;
    const displacement: AutoMovieVector3Tuple = [amount, -amount / 2, 0];
    const moved = closed((point) => {
      ++reads;
      return AutoMovieGeometrySolidVector.add(point, AutoMovieGeometrySolidVector.scale(displacement, 1 - (point[1] - start[1]) / (100 * (high - low))));
    });
    const initial = reads;
    assert.equal(initial, 0);
    let worst = 0;
    for (let j = 0; j <= count; ++j) {
      const t = j / count;
      const place = low + t * (high - low);
      const expected = AutoMovieGeometrySolidVector.add(at(place, 0), AutoMovieGeometrySolidVector.scale(displacement, (1 - t) * (1 - t) * (1 + 2 * t)));
      worst = Math.max(worst,
        AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(moved(place, 0), expected)),
        AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(moved(place, 180), reflectHumanPoint(expected))));
    }
    if (reads !== 1 || worst > 1e-9) issues.push({ amount, reads, worst });
  }
  assert.deepEqual(issues, []);
});

test.each([16, 32])("%i jaw meridians share each border displacement only within one fit", (count) => {
  const { closed } = head();
  const turns = Array.from({ length: count }, (_, i) => (i + 1) / 4);
  const costs: { cold: number; one: number; lattice: number; extra: number; repeat: number }[] = [];
  for (const millimetres of [1, -2, 1]) {
    const map = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
      [x + millimetres * z / 50, y + millimetres, z];
    let reads = 0;
    const fitted = closed((point) => {
      ++reads;
      return map(point);
    });
    const cold = reads;
    // A single requested direction must not prepare the remaining grid.
    const first = fitted(1.56, turns[0]!);
    const one = reads;
    const points = turns.map((turn) => fitted(1.56, turn));
    assert.deepEqual(points[0], first);
    for (let i = count - 1; i >= 0; --i) {
      const turn = turns[i]!;
      const direct = head().closed(map);
      assert.deepEqual(points[i], direct(1.56, turn));
      assert.deepEqual(fitted(1.37, 180 - turn), reflectHumanPoint(direct(1.37, turn)));
      assert.deepEqual(fitted(1.51, turn), direct(1.51, turn));
    }
    const lattice = reads;
    // Fitting a point between columns must neither round it to a
    // drawing direction nor displace that direction's cached result.
    for (const turn of [2.125, 2.375, 2.125]) {
      const direct = head().closed(map);
      for (const place of [1.51, 1.37, 1.56])
        assert.deepEqual(fitted(place, turn), direct(place, turn));
    }
    const extra = reads - lattice;
    for (const [i, turn] of turns.entries()) assert.deepEqual(fitted(1.56, turn), points[i]);
    costs.push({ cold, one, lattice, extra, repeat: reads - lattice - extra });
  }
  assert.ok(costs.every(({ cold, one, lattice, extra, repeat }) =>
    cold === 0 && one === 1 && lattice === count && extra <= 3 && repeat === 0), JSON.stringify(costs));
});
