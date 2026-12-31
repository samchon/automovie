import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLaid } from "./IMassLaid";
import { changedLift } from "./changedLift";
import { layMassCourse } from "./layMassCourse";
import { leanMass } from "./leanMass";
import { prepareLevelFrame } from "./prepareLevelFrame";
import { sortSeconds } from "./sortSeconds";
import { wantDepartures } from "./wantDepartures";
import { writeMassRecords } from "./writeMassRecords";

const zero = { x: 0, y: 0, z: 0 };
const world = {
  frame: prepareLevelFrame({ ...zero, y: 1 }), gravity: { ...zero, y: -10 },
  fall: 10, tolerance: 1e-4, near: 1e-12, fine: 1e-12, close: 1e-6,
};

/** A body with no base rides one or more other bodies throughout this interval. */
function borne(...leaders: IMassLaid[]): IMassLaid {
  return carried(leaders);
}

function carried(leaders: IMassLaid[]): IMassLaid {
  return layMassCourse({
    start: { place: zero, rate: zero }, end: null, wants: [], base: null,
    stretches: [{
      begin: 0, end: 1, law: "borne", joins: [], pushes: [], holders: [...leaders.keys()],
      source: { phase: 0, interval: { start: 0, end: 1 }, mass: 1, contacts: [], applied: [], inner: null },
    }],
  }, world, leaders, () => []);
}

test.each([-1, 1])("a short rise with unchanged endpoint rates moves pressure under shear of sign %i", (sign) => {
  const duration = 0.005;
  const seconds = [0, duration];
  const track = (rise: number, shear: number, floor: number) => ({
    seconds,
    read: (t: number) => {
      const u = t / duration;
      return {
        place: { x: shear * t * t / 2, y: floor + 1 + rise * u * u * (3 - 2 * u), z: 0 },
        rate: { x: shear * t, y: 6 * rise * u * (1 - u) / duration, z: 0 },
      };
    },
  });
  for (const floor of [0, -1, 10]) {
    const prior = track(0, sign, floor);
    const actual = track(1e-5, sign, floor);
    // The 10 micrometre displacement changes the initial lift from 10
    // to 12.4 m/s². The load therefore shifts by more than 19 mm.
    assert.equal(changedLift(seconds, prior, actual, world, () => floor), 0);
    assert.equal(changedLift(seconds, prior, actual, world, () => null), undefined);
    assert.equal(changedLift(seconds, prior, track(1e-5, 0, floor), world, () => floor), undefined);
    assert.equal(changedLift(seconds, actual, actual, world, () => assert.fail("unchanged lift")), undefined);
    assert.equal(changedLift(seconds, prior, track(5e-5, 0, floor), world, () => floor), duration);
  }
});

test("captured holders keep their original way after a supporting group is laid again", () => {
  const floor = (direction: number): IMassLaid => ({
    seconds: [0, 1], stated: [0, 1],
    read: (second) => ({
      place: { ...zero, x: direction * second * second },
      rate: { ...zero, x: 2 * direction * second },
    }),
  });
  const first = floor(1);
  const second = floor(-1);
  const leaders = [first];
  const earlier = carried(leaders);
  leaders[0] = second;
  const later = carried(leaders);
  for (const t of [0.75, 0.25, 0.75]) {
    assert.deepEqual(earlier.read(t, "right"), first.read(t, "right"));
    assert.deepEqual(later.read(t, "right"), second.read(t, "right"));
    assert.deepEqual(borne(earlier, later).read(t, "right"), { place: zero, rate: zero });
  }
});

test.each([4, 8])("a stack of %i holders evaluates the bottom once per side and instant", (depth) => {
  let visits = 0;
  const floor: IMassLaid = {
    seconds: [0, 0.5, 1], stated: [0, 0.5, 1],
    read: (second, side) => {
      ++visits;
      const sign = second < 0.5 || (second === 0.5 && side === "left") ? 1 : -1;
      const elapsed = Math.min(second, 1 - second);
      const rise = elapsed * elapsed;
      const speed = sign * 2 * elapsed;
      return { place: { x: rise, y: 2 * rise, z: 3 * rise }, rate: { x: speed, y: 2 * speed, z: 3 * speed } };
    },
  };
  let top = floor;
  for (let n = 0; n < depth; ++n) top = borne(top);
  const diamond = borne(borne(top), borne(top));
  const counts: number[] = [];
  for (const course of [top, diamond])
    for (const [second, side] of [[0.375, "right"], [0.5, "right"], [0.5, "left"], [0.75, "left"]] as const) {
      const expected = floor.read(second, side);
      visits = 0;
      assert.deepEqual(course.read(second, side), expected);
      counts.push(visits);
    }
  assert.deepEqual(counts, Array(8).fill(1));
});

test.each([-1, 1])("a carried rise of sign %i keeps the pressure on the sole between level wishes", (sign) => {
  const up = { ...zero, y: 1 };
  const half = 0.1;
  const contacts = [{
    moves: null,
    at: {
      relation: 0, normal: up, friction: 1, most: null, share: null, force: null, habit: null, pull: 0,
      corners: [-half, half].flatMap((x) => [-half, half].map((z) => ({ x, y: 0, z }))),
    },
  }];
  // A joint raises or lowers the mass by a centimetre after the wish.
  // At both ends of that interval the offset and its rate vanish.
  const times = Float64Array.of(0, 0.65, 0.75, 0.85, 1);
  const coefficients = new Float64Array(48);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 16, times[2]! - times[1]!, 0, 0, sign * 0.01, 0);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 28, times[3]! - times[2]!, sign * 0.01, 0, 0, 0);
  const course: IMassCourse = {
    start: { place: up, rate: zero }, end: null, base: null,
    wants: [{ second: 0.5, rank: 1, weight: 1, along: [{ direction: { ...zero, z: 1 }, place: 0.05 }] }],
    stretches: [{
      begin: 0, end: 1, law: "borne", joins: [], pushes: [], holders: [],
      source: {
        phase: 0, interval: { start: 0, end: 1 }, mass: 20, contacts, applied: [], inner: null,
        rise: { kind: "place", width: 3, times, coefficients },
      },
    }],
  };
  const laid = layMassCourse(course, world, [], () => []);
  assert.deepEqual(laid.stated, [0, 0.5, 1]);
  assert.ok(Math.abs(laid.read(0.5, "right").place.z - 0.05) <= world.tolerance);
  assert.ok(Math.abs(laid.read(0.75, "right").place.y - 1 - sign * 0.01) <= world.tolerance);
  const [record] = writeMassRecords(
    Int32Array.of(0), course.stretches, laid, world, () => ({ force: zero, moment: zero }),
  );
  const { centre, load } = record!;
  const place = new Float64Array(3);
  const force = new Float64Array(3);
  let reserve = Infinity;
  for (let i = 1; i < centre.times.length; ++i) {
    const from = centre.times[i - 1]!;
    const to = centre.times[i]!;
    for (const second of [from, (from + to) / 2, to]) {
      const side = second === to ? "left" : "right";
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(centre, second, side, place, null);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(load!.force, second, side, force, null);
      assert.ok(force[1]! > Math.abs(force[2]!));
      const pressure = place[2]! - place[1]! * force[2]! / force[1]!;
      reserve = Math.min(reserve, half - Math.abs(pressure));
    }
  }
  assert.ok(reserve >= -world.tolerance, String(reserve));
});

test.each([-1, 1])("a joint rise of sign %i leaves zero reaction on both sides of a flight", (sign) => {
  const up = { ...zero, y: 1 };
  const contacts = [{
    moves: null,
    at: {
      relation: 0, normal: up, friction: 1, most: null, share: null, force: null, habit: null, pull: 0,
      corners: [-1, 1].flatMap((x) => [-1, 1].map((z) => ({ x, y: 0, z }))),
    },
  }];
  // The last and first 20 ms have different curvature from the rest
  // of the stance. The joint returns to rest at each flight boundary.
  const rise = (begin: number, knot: number, end: number): IAutoMovieStagedCurve => {
    const coefficients = new Float64Array(24);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4, knot - begin, 0, 0, sign * 0.0001, 0);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 16, end - knot, sign * 0.0001, 0, 0, 0);
    return { kind: "place", width: 3, times: Float64Array.of(begin, knot, end), coefficients };
  };
  const stretch = (
    phase: number,
    start: number,
    end: number,
    lift?: IAutoMovieStagedCurve,
  ): IMassCourse["stretches"][number] => ({
    begin: start, end, law: lift ? "borne" : "free", joins: [], pushes: [], holders: [],
    source: {
      phase, interval: { start, end }, mass: 20, contacts: lift ? contacts : [], applied: [], inner: null,
      ...(lift && { rise: lift }),
    },
  });
  const course: IMassCourse = {
    start: { place: up, rate: zero }, end: null, base: null,
    wants: [0.4, 0.8].map((second) => ({
      second, rank: 1, weight: 1, along: [{ direction: up, place: 1 }],
    })),
    stretches: [
      stretch(0, 0, 0.4, rise(0, 0.38, 0.4)),
      stretch(1, 0.4, 0.8),
      stretch(2, 0.8, 1.3, rise(0.8, 0.82, 1.3)),
    ],
  };
  const { wants, departures } = wantDepartures(course, world.near, world.fall);
  const laid = layMassCourse({ ...course, wants: [...wants, ...departures] }, world, [], () => []);
  const records = writeMassRecords(
    Int32Array.of(0), course.stretches, laid, world, () => ({ force: zero, moment: zero }),
  );
  for (const [i, second, side, rate] of [[0, 0.4, "left", 2], [2, 0.8, "right", -2]] as const) {
    const force = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(records[i]!.load!.force, second, side, force, null);
    assert.ok(Math.abs(laid.read(second, side).rate.y - rate) < 1e-10);
    assert.ok(Math.hypot(...force) < 1e-6, `${force} N at ${second} s`);
  }
});

test("a leaning takeoff push keeps its zero-moment support nonnegative across the eased release ramp", () => {
  const gravity = { x: 0, y: -9.81, z: 0 };
  const frame = prepareLevelFrame({ x: 0, y: 1, z: 0 });
  const socialWorld = {
    frame,
    gravity,
    fall: 9.81,
    tolerance: 0.001,
    near: 1e-9,
    fine: 1e-6,
    close: 1e-6,
  };
  const corners = [
    { x: 0.4, y: 0, z: 0.25 },
    { x: 0.2, y: 0, z: 0.25 },
    { x: 0.4, y: 0, z: -0.25 },
    { x: 0.2, y: 0, z: -0.25 },
  ];
  const contacts = corners.map((corner, relation) => ({
    moves: null,
    at: {
      relation,
      corners: [corner],
      normal: { x: 0, y: 1, z: 0 },
      friction: 1,
      most: null,
      share: null,
      force: null,
      habit: null,
      pull: 0,
    },
  }));
  const reaches = corners.map((_corner, branch) => ({
    middle: {
      kind: "place" as const,
      width: 3 as const,
      times: Float64Array.of(0, 1.8),
      coefficients: Float64Array.of(
        0.3, 0, 0, 0,
        0, 0, 0, 0,
        0, 0, 0, 0,
      ),
    },
    span: 0.6,
    fixed: true,
    branch,
  }));
  const course: IMassCourse = {
    start: { place: { x: 0.3, y: 0.52, z: 0 }, rate: zero },
    end: null,
    base: null,
    wants: [
      {
        second: 0.4,
        rank: 1,
        weight: 1,
        along: [
          { direction: { x: 1, y: 0, z: 0 }, place: 0.3 },
          { direction: { x: 0, y: 1, z: 0 }, place: 0.4 },
          { direction: { x: 0, y: 0, z: 1 }, place: 0 },
        ],
      },
      {
        second: 0.65,
        rank: 1,
        weight: 1,
        along: [{ direction: { x: 0, y: 1, z: 0 }, place: 0.52 }],
      },
      {
        second: 0.85,
        rank: 1,
        weight: 1,
        along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.249 }],
      },
      {
        second: 0.9,
        rank: 1,
        weight: 1,
        along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.25 }],
      },
      {
        second: 1.05,
        rank: 1,
        weight: 1,
        along: [{ direction: { x: 0, y: 1, z: 0 }, place: 0.52 }],
      },
    ],
    stretches: [
      {
        begin: 0,
        end: 0.65,
        law: "borne",
        joins: [],
        pushes: [],
        holders: [],
        source: { phase: 0, interval: { start: 0, end: 0.65 }, mass: 20, contacts, reaches, applied: [], inner: null },
      },
      {
        begin: 0.65,
        end: 1.05,
        law: "free",
        joins: [],
        pushes: [],
        holders: [],
        source: { phase: 1, interval: { start: 0.65, end: 1.05 }, mass: 20, contacts: [], applied: [], inner: null },
      },
      {
        begin: 1.05,
        end: 1.8,
        law: "borne",
        joins: [],
        pushes: [],
        holders: [],
        source: { phase: 2, interval: { start: 1.05, end: 1.8 }, mass: 20, contacts, reaches, applied: [], inner: null },
      },
    ],
  };
  const runTakeoff = (tolerance: number) => {
    const testWorld = { ...socialWorld, tolerance };
    const { wants, departures } = wantDepartures(course, testWorld.near, testWorld.fall);
    const laid = layMassCourse({ ...course, wants: [...wants, ...departures] }, testWorld, [], () => []);
    const atLeave = laid.read(0.65, "left");
    assert.ok(atLeave.place.y > 0.5 && atLeave.rate.y > 1.8 && atLeave.place.x < 0.255, JSON.stringify(atLeave));
    const [push] = writeMassRecords(
      Int32Array.of(0),
      course.stretches,
      { ...laid, seconds: sortSeconds(laid.seconds, testWorld.near) },
      testWorld,
      () => ({ force: zero, moment: zero }),
    );
    const { centre } = push!;
    let worst = Infinity;
    let worstAt = 0;
    let worstState = "";
    let at0645 = Infinity;
    const supportContacts = contacts.map(({ at }) => at);
    const checkAt = (t: number): void => {
      if (t >= 0.65) return;
      const { piece, seconds: u } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(centre.times, t, "right");
      const at = 12 * piece;
      const pos = {
        x: AutoMovieGeometryCubicPieceOperations.cubicValue(centre.coefficients, at, u),
        y: AutoMovieGeometryCubicPieceOperations.cubicValue(centre.coefficients, at + 4, u),
        z: AutoMovieGeometryCubicPieceOperations.cubicValue(centre.coefficients, at + 8, u),
      };
      const acc = {
        x: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centre.coefficients, at, u),
        y: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centre.coefficients, at + 4, u),
        z: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centre.coefficients, at + 8, u),
      };
      const sup = AutoMovieKinematicsMassSupport.measure({
        mass: 20,
        gravity,
        centre: pos,
        acceleration: acc,
        turning: zero,
        force: zero,
        moment: zero,
        contacts: supportContacts,
        tolerance: Math.min(0.0001, tolerance),
        loads: false,
      });
      assert.ok(sup.success);
      if (t === 0.645) at0645 = sup.value.reserve;
      if (sup.value.reserve < worst) {
        worst = sup.value.reserve;
        worstAt = t;
        worstState = JSON.stringify({ t, pos, acc, reserve: sup.value.reserve });
      }
    };
    // Independent fixed instants (including the pre-fix 0.645 s failing witness and 0.49 s / 0.6492 s controls)
    // so subdivision cannot move samples away from previously observed dips.
    for (const fixed of [0.49, 0.4900130645484858, 0.6387621313500691, 0.645, 0.6492]) checkAt(fixed);
    for (let step = 0; step < 125; ++step) checkAt(0.4 + step * 0.002);
    for (let i = 0; i + 1 < centre.times.length; ++i) {
      const t0 = centre.times[i]!;
      const t1 = centre.times[i + 1]!;
      for (const u of [0, (t1 - t0) / 2, t1 - t0]) checkAt(t0 + u);
    }
    return { worst, worstAt, worstState, at0645 };
  };
  const coarse = runTakeoff(0.001);
  // Pre-fix HEAD 784eda99f36 dipped to -0.000918 m at 0.645 s; geometric lift grading keeps both the
  // 0.645 s witness and the whole eased release ramp strictly inside the requested tolerance.
  assert.ok(coarse.at0645 >= -0.0006, `0.645 s witness dipped at 1 mm budget: ${coarse.at0645}`);
  assert.ok(coarse.worst >= -0.001, `takeoff support exceeded 1 mm tolerance at ${coarse.worstAt}: ${coarse.worstState}`);
  const tight = runTakeoff(0.0001);
  assert.ok(tight.at0645 >= -1e-4, `0.645 s witness dipped at 0.1 mm budget: ${tight.at0645}`);
  assert.ok(tight.worst >= -1e-4, `tight takeoff support dipped at ${tight.worstAt}: ${tight.worstState}`);
});

test("lift subdivision and Picard refinement scale linearly from N to 2N stretches and skip work on flat spans", () => {
  const gravity = { x: 0, y: -9.81, z: 0 };
  const frame = prepareLevelFrame({ x: 0, y: 1, z: 0 });
  const testWorld = {
    frame,
    gravity,
    fall: 9.81,
    tolerance: 0.001,
    near: 1e-9,
    fine: 1e-6,
    close: 1e-6,
  };
  const contacts = [
    { x: 0.1, y: 0, z: 0.1 },
    { x: -0.1, y: 0, z: 0.1 },
    { x: 0.1, y: 0, z: -0.1 },
    { x: -0.1, y: 0, z: -0.1 },
  ].map((corner, relation) => ({
    moves: null,
    at: {
      relation,
      corners: [corner],
      normal: { x: 0, y: 1, z: 0 },
      friction: 1,
      most: null,
      share: null,
      force: null,
      habit: null,
      pull: 0,
    },
  }));
  const measure = (count: number, varying: boolean) => {
    let reads = 0;
    const stretches = Array.from({ length: count }, (_, i) => ({
      begin: i * 0.5,
      end: (i + 1) * 0.5,
      law: "borne" as const,
      joins: [],
      pushes: [],
      holders: [],
      source: {
        phase: i,
        interval: { start: i * 0.5, end: (i + 1) * 0.5 },
        mass: 20,
        contacts,
        applied: [],
        inner: null,
      },
    }));
    const rising = {
      seconds: Array.from({ length: 2 * count + 1 }, (_, i) => i * 0.25),
      read: (second: number) => {
        ++reads;
        if (!varying) return { place: { x: 0, y: 0.52, z: 0 }, rate: zero };
        const phase = second % 0.5;
        const u = phase / 0.5;
        // Steep symmetric lift oscillation centered at y = 0.52 (g + a_y spans 0.34..19.28 m/s^2).
        const angle = 2 * Math.PI * u;
        const y = 0.52 - 0.06 * Math.cos(angle);
        const vy = 0.06 * (2 * Math.PI / 0.5) * Math.sin(angle);
        return { place: { x: 0, y, z: 0 }, rate: { x: 0, y: vy, z: 0 } };
      },
    };
    const leans = leanMass(
      {
        start: { place: { x: 0, y: 0.52, z: 0 }, rate: zero },
        end: { place: { x: 0, y: 0.52, z: 0 }, rate: zero },
        base: null,
        wants: Array.from({ length: count }, (_, i) => ({
          second: i * 0.5 + 0.25,
          rank: 1,
          weight: 1,
          along: [{ direction: { x: 1, y: 0, z: 0 }, place: i % 2 === 0 ? 0.04 : -0.04 }],
        })),
        stretches,
      },
      testWorld,
      () => [],
      rising,
    );
    const knots = leans.reduce((sum, one) => sum + (one?.seconds.length ?? 0), 0);
    return { reads, knots };
  };
  const flat4 = measure(4, false);
  const flat8 = measure(8, false);
  const ramp4 = measure(4, true);
  const ramp8 = measure(8, true);
  // Flat stretches do no extra lift subdivisions or midpoint reads, and both modes scale linearly from N to 2N.
  assert.ok(flat4.knots < ramp4.knots, `flat knots (${flat4.knots}) should stay below varying-lift knots (${ramp4.knots})`);
  assert.ok(flat4.reads < ramp4.reads, `flat reads (${flat4.reads}) should stay below varying-lift reads (${ramp4.reads})`);
  assert.ok(flat8.reads <= 2.2 * flat4.reads, `flat reads did not scale linearly: ${flat4.reads} -> ${flat8.reads}`);
  assert.ok(ramp8.reads <= 2.2 * ramp4.reads, `ramp reads did not scale linearly: ${ramp4.reads} -> ${ramp8.reads}`);
  assert.ok(ramp8.knots <= 2.2 * ramp4.knots, `ramp knots did not scale linearly: ${ramp4.knots} -> ${ramp8.knots}`);
});

test("leanMass respects the 3D coupled yaw-twist corner chamfer under horizontal acceleration and limb pitching", () => {
  const gravity = { x: 0, y: -9.80665, z: 0 };
  const frame = prepareLevelFrame({ x: 0, y: 1, z: 0 });
  const tolerance = 0.001;
  const testWorld = {
    frame,
    gravity,
    fall: 9.80665,
    tolerance,
    near: 1e-9,
    fine: 1e-6,
    close: 1e-6,
  };
  // Rectangular stance matching Dance.sway rear-right heel corner (-0.11055, -0.05768) with friction 0.6.
  const corners = [
    { x: -0.11055, y: 0, z: -0.05768 },
    { x: 0.11055, y: 0, z: -0.05768 },
    { x: 0.11055, y: 0, z: 0.1538 },
    { x: -0.11055, y: 0, z: 0.1538 },
  ];
  const contact = {
    moves: null,
    at: {
      relation: 0,
      corners,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.6,
      most: null,
      share: null,
      force: null,
      habit: null,
      pull: 0,
    },
  };
  // Pure horizontal pitch angular momentum rate H'_x = +35 N*m (H'_y === 0 identically!),
  // active across [0, 1.5] so lateral acceleration a_x couples with H'_x into a +2.5 N*m yaw twist.
  const innerCurve: IAutoMovieStagedCurve = {
    kind: "place",
    width: 3,
    times: Float64Array.of(0, 1.5),
    coefficients: Float64Array.of(
      0, 35, 0, 0,
      0, 0, 0, 0,
      0, -7, 0, 0,
    ),
  };
  const course = {
    start: { place: { x: 0, y: 1.0346, z: 0 }, rate: zero },
    end: null,
    base: null,
    // Pull strongly toward the (-x, -z) corner at t = 0.75 s and return at 1.5 s so a_x > 0 puts the flat ZMP on (-0.11055, -0.05768).
    wants: [
      {
        second: 0.75,
        rank: 1,
        weight: 1,
        along: [
          { direction: { x: 1, y: 0, z: 0 }, place: -0.08 },
          { direction: { x: 0, y: 0, z: 1 }, place: -0.04 },
        ],
      },
      {
        second: 1.5,
        rank: 1,
        weight: 1,
        along: [
          { direction: { x: 1, y: 0, z: 0 }, place: 0 },
          { direction: { x: 0, y: 0, z: 1 }, place: 0 },
        ],
      },
    ],
    stretches: [{
      begin: 0,
      end: 1.5,
      law: "borne" as const,
      joins: [],
      pushes: [],
      holders: [],
      source: {
        phase: 0,
        interval: { start: 0, end: 1.5 },
        mass: 62,
        contacts: [contact],
        applied: [],
        inner: innerCurve,
      },
    }],
  };
  let burdenReadsWithInner = 0;
  const laid = layMassCourse(course, testWorld, [], () => {
    ++burdenReadsWithInner;
    return [];
  });
  let burdenReadsNoInner = 0;
  const laidNoInner = layMassCourse(
    {
      ...course,
      stretches: course.stretches.map((stretch) => ({
        ...stretch,
        source: { ...stretch.source, inner: null },
      })),
    },
    testWorld,
    [],
    () => {
      ++burdenReadsNoInner;
      return [];
    },
  );
  assert.ok(laidNoInner.seconds.length >= 2);
  // Stretches without limb pitching skip the coupled yaw-twist pass entirely.
  assert.ok(
    burdenReadsNoInner < burdenReadsWithInner,
    `expected zero-inner fast path (${burdenReadsNoInner}) to do fewer outline reads than coupled-yaw (${burdenReadsWithInner})`,
  );
  const [record] = writeMassRecords(
    Int32Array.of(0),
    course.stretches,
    laid,
    testWorld,
    () => ({ force: zero, moment: zero }),
  );
  assert.ok(record?.centre);
  const { centre } = record;
  let worst = Infinity;
  let worstAt = 0;
  for (let i = 0; i <= 150; ++i) {
    const t = i * 0.01;
    const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(centre.times, t, "right", 1);
    const at = 12 * spot.piece;
    const u = t - centre.times[spot.piece]!;
    const pos = {
      x: AutoMovieGeometryCubicPieceOperations.cubicValue(centre.coefficients, at, u),
      y: AutoMovieGeometryCubicPieceOperations.cubicValue(centre.coefficients, at + 4, u),
      z: AutoMovieGeometryCubicPieceOperations.cubicValue(centre.coefficients, at + 8, u),
    };
    const acc = {
      x: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centre.coefficients, at, u),
      y: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centre.coefficients, at + 4, u),
      z: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centre.coefficients, at + 8, u),
    };
    const sup = AutoMovieKinematicsMassSupport.measure({
      mass: 62,
      gravity,
      centre: pos,
      acceleration: acc,
      turning: { x: 35, y: 0, z: -7 },
      force: zero,
      moment: zero,
      contacts: [contact.at],
      tolerance: 1e-4,
      loads: false,
    });
    assert.ok(sup.success);
    if (sup.value.reserve < worst) {
      worst = sup.value.reserve;
      worstAt = t;
    }
  }
  assert.ok(worst >= -tolerance, `3D coupled yaw-twist support reserve dipped to ${worst} m at ${worstAt} s`);

  // Verify coupled yaw-twist outline reads scale linearly from N to 2N stretches.
  const countReads = (stretchesCount: number): number => {
    let reads = 0;
    const stretches = Array.from({ length: stretchesCount }, (_, i) => ({
      begin: i * 1.5,
      end: (i + 1) * 1.5,
      law: "borne" as const,
      joins: [],
      pushes: [],
      holders: [],
      source: {
        phase: i,
        interval: { start: i * 1.5, end: (i + 1) * 1.5 },
        mass: 62,
        contacts: [contact],
        applied: [],
        inner: {
          ...innerCurve,
          times: Float64Array.of(i * 1.5, (i + 1) * 1.5),
        },
      },
    }));
    layMassCourse(
      {
        start: { place: { x: 0, y: 1.0346, z: 0 }, rate: zero },
        end: null,
        base: null,
        wants: Array.from({ length: stretchesCount }, (_, i) => ({
          second: i * 1.5 + 0.75,
          rank: 1,
          weight: 1,
          along: [
            { direction: { x: 1, y: 0, z: 0 }, place: -0.08 },
            { direction: { x: 0, y: 0, z: 1 }, place: -0.04 },
          ],
        })),
        stretches,
      },
      testWorld,
      [],
      () => {
        ++reads;
        return [];
      },
    );
    return reads;
  };
  const reads2 = countReads(2);
  const reads4 = countReads(4);
  assert.ok(
    reads2 > 0 && Number.isFinite(reads2) && reads4 > 0 && Number.isFinite(reads4),
    `expected positive finite outline reads for coupled yaw-twist, got ${reads2} -> ${reads4}`,
  );
  assert.ok(
    reads4 <= 2.3 * reads2,
    `coupled yaw-twist outline reads did not scale linearly from N=2 to 2N=4: ${reads2} -> ${reads4}`,
  );

  // Two adjacent stretches sharing a boundary at 1.5 s where stretch 1 triggers
  // coupled yaw-twist tightening and propagates acceleration back into stretch 0:
  // verify independent 3D support reserve across both stretches including both sides of 1.5 s.
  const twoStretchCourse = {
    start: { place: { x: 0, y: 1.0346, z: 0 }, rate: zero },
    end: null,
    base: null,
    wants: [
      {
        second: 0.75,
        rank: 1,
        weight: 1,
        along: [
          { direction: { x: 1, y: 0, z: 0 }, place: -0.02 },
          { direction: { x: 0, y: 0, z: 1 }, place: -0.01 },
        ],
      },
      {
        second: 2.25,
        rank: 1,
        weight: 1,
        along: [
          { direction: { x: 1, y: 0, z: 0 }, place: -0.08 },
          { direction: { x: 0, y: 0, z: 1 }, place: -0.04 },
        ],
      },
      {
        second: 3.0,
        rank: 1,
        weight: 1,
        along: [
          { direction: { x: 1, y: 0, z: 0 }, place: 0 },
          { direction: { x: 0, y: 0, z: 1 }, place: 0 },
        ],
      },
    ],
    stretches: [
      {
        begin: 0,
        end: 1.5,
        law: "borne" as const,
        joins: [],
        pushes: [],
        holders: [],
        source: {
          phase: 0,
          interval: { start: 0, end: 1.5 },
          mass: 62,
          contacts: [contact],
          applied: [],
          inner: {
            kind: "place" as const,
            width: 3 as const,
            times: Float64Array.of(0, 1.5),
            coefficients: Float64Array.of(0, 20, 0, 0, 0, 0, 0, 0, 0, -4, 0, 0),
          },
        },
      },
      {
        begin: 1.5,
        end: 3.0,
        law: "borne" as const,
        joins: [],
        pushes: [],
        holders: [],
        source: {
          phase: 1,
          interval: { start: 1.5, end: 3.0 },
          mass: 62,
          contacts: [contact],
          applied: [],
          inner: { ...innerCurve, times: Float64Array.of(1.5, 3.0) },
        },
      },
    ],
  };
  const twoLaid = layMassCourse(twoStretchCourse, testWorld, [], () => []);
  const twoRecords = writeMassRecords(
    Int32Array.of(0),
    twoStretchCourse.stretches,
    twoLaid,
    testWorld,
    () => ({ force: zero, moment: zero }),
  );
  assert.equal(twoRecords.length, 2);
  let twoWorst = Infinity;
  let twoWorstAt = 0;
  for (let stretchIdx = 0; stretchIdx < 2; ++stretchIdx) {
    const centreCurve = twoRecords[stretchIdx]!.centre;
    assert.ok(centreCurve);
    const startT = stretchIdx * 1.5;
    const turn = stretchIdx === 0 ? { x: 20, y: 0, z: -4 } : { x: 35, y: 0, z: -7 };
    for (let i = 0; i <= 75; ++i) {
      const t = startT + i * 0.02;
      const side = i === 75 ? "left" : "right";
      const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(centreCurve.times, t, side, 1);
      const at = 12 * spot.piece;
      const u = t - centreCurve.times[spot.piece]!;
      const pos = {
        x: AutoMovieGeometryCubicPieceOperations.cubicValue(centreCurve.coefficients, at, u),
        y: AutoMovieGeometryCubicPieceOperations.cubicValue(centreCurve.coefficients, at + 4, u),
        z: AutoMovieGeometryCubicPieceOperations.cubicValue(centreCurve.coefficients, at + 8, u),
      };
      const acc = {
        x: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centreCurve.coefficients, at, u),
        y: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centreCurve.coefficients, at + 4, u),
        z: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centreCurve.coefficients, at + 8, u),
      };
      const sup = AutoMovieKinematicsMassSupport.measure({
        mass: 62,
        gravity,
        centre: pos,
        acceleration: acc,
        turning: turn,
        force: zero,
        moment: zero,
        contacts: [contact.at],
        tolerance: 1e-4,
        loads: false,
      });
      assert.ok(sup.success);
      if (sup.value.reserve < twoWorst) {
        twoWorst = sup.value.reserve;
        twoWorstAt = t;
      }
    }
  }
  assert.ok(
    twoWorst >= -tolerance,
    `two-stretch coupled yaw-twist reserve dipped to ${twoWorst} m at ${twoWorstAt} s`,
  );
});

test("a leaning takeoff with offset foot reaches re-aligns lift and keeps support reserve nonnegative", () => {
  const gravity = { x: 0, y: -9.81, z: 0 };
  const frame = prepareLevelFrame({ x: 0, y: 1, z: 0 });
  const socialWorld = {
    frame,
    gravity,
    fall: 9.81,
    tolerance: 0.001,
    near: 1e-9,
    fine: 1e-6,
    close: 1e-6,
  };
  const corners = [
    { x: 0.4, y: 0, z: 0.25 },
    { x: 0.2, y: 0, z: 0.25 },
    { x: 0.4, y: 0, z: -0.25 },
    { x: 0.2, y: 0, z: -0.25 },
  ];
  const contacts = corners.map((corner, relation) => ({
    moves: null,
    at: {
      relation,
      corners: [corner],
      normal: { x: 0, y: 1, z: 0 },
      friction: 1,
      most: null,
      share: null,
      force: null,
      habit: null,
      pull: 0,
    },
  }));
  // Each leg is anchored at its actual foot corner (offset +/-0.10 m in x, +/-0.25 m in z)
  // with span 0.586 m so leaning toward x = 0.25 actively shortens takeoff height below 0.52 m.
  const reaches = corners.map((corner, branch) => ({
    middle: {
      kind: "place" as const,
      width: 3 as const,
      times: Float64Array.of(0, 1.8),
      coefficients: Float64Array.of(
        corner.x, 0, 0, 0,
        0, 0, 0, 0,
        corner.z, 0, 0, 0,
      ),
    },
    span: 0.586,
    fixed: true,
    branch,
  }));
  const course: IMassCourse = {
    start: { place: { x: 0.3, y: 0.52, z: 0 }, rate: zero },
    end: null,
    base: null,
    wants: [
      {
        second: 0.4,
        rank: 1,
        weight: 1,
        along: [
          { direction: { x: 1, y: 0, z: 0 }, place: 0.3 },
          { direction: { x: 0, y: 1, z: 0 }, place: 0.4 },
          { direction: { x: 0, y: 0, z: 1 }, place: 0 },
        ],
      },
      {
        second: 0.65,
        rank: 1,
        weight: 1,
        along: [{ direction: { x: 0, y: 1, z: 0 }, place: 0.52 }],
      },
      {
        second: 0.85,
        rank: 1,
        weight: 1,
        along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.249 }],
      },
      {
        second: 0.9,
        rank: 1,
        weight: 1,
        along: [{ direction: { x: 1, y: 0, z: 0 }, place: 0.25 }],
      },
      {
        second: 1.05,
        rank: 1,
        weight: 1,
        along: [{ direction: { x: 0, y: 1, z: 0 }, place: 0.52 }],
      },
    ],
    stretches: [
      {
        begin: 0,
        end: 0.65,
        law: "borne",
        joins: [],
        pushes: [],
        holders: [],
        source: { phase: 0, interval: { start: 0, end: 0.65 }, mass: 20, contacts, reaches, applied: [], inner: null },
      },
      {
        begin: 0.65,
        end: 1.05,
        law: "free",
        joins: [],
        pushes: [],
        holders: [],
        source: { phase: 1, interval: { start: 0.65, end: 1.05 }, mass: 20, contacts: [], applied: [], inner: null },
      },
      {
        begin: 1.05,
        end: 1.8,
        law: "borne",
        joins: [],
        pushes: [],
        holders: [],
        source: { phase: 2, interval: { start: 1.05, end: 1.8 }, mass: 20, contacts, reaches, applied: [], inner: null },
      },
    ],
  };
  const { wants, departures } = wantDepartures(course, socialWorld.near, socialWorld.fall);
  const laid = layMassCourse({ ...course, wants: [...wants, ...departures] }, socialWorld, [], () => []);
  const atLeave = laid.read(0.65, "left");
  assert.ok(atLeave.place.y < 0.519, `offset foot reaches must shorten takeoff height, got ${atLeave.place.y}`);
  const [push] = writeMassRecords(
    Int32Array.of(0),
    course.stretches,
    { ...laid, seconds: sortSeconds(laid.seconds, socialWorld.near) },
    socialWorld,
    () => ({ force: zero, moment: zero }),
  );
  const { centre } = push!;
  const supportContacts = contacts.map(({ at }) => at);
  let worst = Infinity;
  let worstAt = 0;
  for (const t of [0.49, 0.62333, 0.635, 0.6387621313500691, 0.642, 0.645, 0.64671, 0.6492]) {
    const { piece, seconds: u } = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(centre.times, t, "right");
    const at = 12 * piece;
    const pos = {
      x: AutoMovieGeometryCubicPieceOperations.cubicValue(centre.coefficients, at, u),
      y: AutoMovieGeometryCubicPieceOperations.cubicValue(centre.coefficients, at + 4, u),
      z: AutoMovieGeometryCubicPieceOperations.cubicValue(centre.coefficients, at + 8, u),
    };
    const acc = {
      x: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centre.coefficients, at, u),
      y: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centre.coefficients, at + 4, u),
      z: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(centre.coefficients, at + 8, u),
    };
    const sup = AutoMovieKinematicsMassSupport.measure({
      mass: 20,
      gravity,
      centre: pos,
      acceleration: acc,
      turning: zero,
      force: zero,
      moment: zero,
      contacts: supportContacts,
      tolerance: 1e-4,
      loads: false,
    });
    assert.ok(sup.success);
    if (sup.value.reserve < worst) {
      worst = sup.value.reserve;
      worstAt = t;
    }
  }
  assert.ok(
    worst >= -socialWorld.tolerance,
    `offset-reach takeoff support dipped to ${worst} m at ${worstAt} s`,
  );
});
