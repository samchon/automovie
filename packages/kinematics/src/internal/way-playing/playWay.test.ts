import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieStagingCoursePoints } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { targetSeconds } from "../least-work/targetSeconds";
import { acceptStaged } from "../test/acceptStaged";
import { standBodies } from "../test/standBodies";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { neverComes } from "../test/trial/neverComes";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { turnBy } from "../test/trial/turnBy";
import { withTimed } from "../test/trial/withTimed";
import { keyedProgress } from "./keyedProgress";
import { playWay } from "./playWay";
import { waysAt } from "./waysAt";

/**
 * The seconds at which a way of one second passes a corner, for a progress of one cubic. The way is timed already and
 * its curves are not read, so only the search for the pass runs.
 */
const passCorner = (coefficients: readonly number[], corner: number) => {
  const told: Parameters<Parameters<typeof playWay>[0]["passes"]["tell"]>[0][] = [];
  const unused = (): never => assert.fail("a timed way asks for no other calculation");
  const progress = { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.from(coefficients) };
  const played = acceptStaged(playWay({
    passes: {
      layWay: unused,
      timeWay: unused,
      playWay: () => ({ success: true, value: { place: progress, attitude: null, roll: null } }) as never,
      tell: (finding) => void told.push(finding),
    },
    staging: {
      staging: { ...TRIAL_SETTING, id: "corner" },
      statements: [{ address: { path: ["way"], passes: [] }, from: 0, to: 1, cuts: [], moments: new Int32Array(0) }],
      durations: [],
    } as never,
    way: {
      statement: 0, path: { pace: { type: "keyed" }, course: { type: "rate" } }, frame: { type: "fixed", body: -1, link: 0 },
      laid: { place: progress, attitude: null, corners: Float64Array.of(corner), length: 1 }, marks: [],
      shortest: { progress, scales: true, least: 1, most: 1 },
    } as never,
    seconds: Float64Array.of(0, 1),
  }));
  return { passes: [...(played.passes ?? [])], told };
};

/** Passes of a multi-piece progress clock at the given corners. */
const passProgress = (
  times: readonly number[],
  coefficients: readonly number[],
  corners: readonly number[],
) => {
  const told: Parameters<Parameters<typeof playWay>[0]["passes"]["tell"]>[0][] = [];
  const unused = (): never => assert.fail("a timed way asks for no other calculation");
  const progress = {
    kind: "scalar", width: 1, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients),
  };
  const played = acceptStaged(playWay({
    passes: {
      layWay: unused, timeWay: unused,
      playWay: () => ({ success: true, value: { place: progress, attitude: null, roll: null } }) as never,
      tell: (finding) => void told.push(finding),
    },
    staging: {
      staging: { ...TRIAL_SETTING, id: "corner" },
      statements: [{ address: { path: ["way"], passes: [] }, from: 0, to: 1, cuts: [], moments: new Int32Array(0) }],
      durations: [],
    } as never,
    way: {
      statement: 0, path: { pace: { type: "keyed" }, course: { type: "rate" } }, frame: { type: "fixed", body: -1, link: 0 },
      laid: { place: progress, attitude: null, corners: Float64Array.from(corners), length: 1 }, marks: [],
      shortest: { progress, scales: true, least: 1, most: 1 },
    } as never,
    seconds: Float64Array.of(times[0]!, times.at(-1)!),
  }));
  return { passes: [...(played.passes ?? [])], told };
};

test("a corner that the steps certify has its second, and nothing is told", () => {
  // The progress t^3 passes an eighth at a half.
  const { passes, told } = passCorner([0, 0, 0, 1], 0.125);
  assert.equal(passes.length, 1);
  near(passes[0]!, 0.5, 1e-8, "the second of the pass");
  assert.deepEqual(told, []);
});

test("multi-piece progress reversing across a flat span passes corners in order once", () => {
  // 0 -> 0.5 on [0, 0.5], flat 0.5 on [0.5, 0.75], 0.5 -> 0 on [0.75, 1].
  const { passes, told } = passProgress(
    [0, 0.5, 0.75, 1],
    [0, 1, 0, 0, 0.5, 0, 0, 0, 0.5, -2, 0, 0],
    [0, 0.25, 0.5, 0.75, 1],
  );
  assert.deepEqual([...passes].map((second) => Number(second.toPrecision(12))), [0.25, 0.5, 0.75, 0.875]);
  assert.deepEqual(told, []);
});

test("an unresolved 24-step bracket warns in both directions without a false pass", () => {
  const slope = 1e-12;
  const cases = [
    { coefficients: [0.234375 - slope / 4, 0.1875 + slope, -0.75, 1], root: 0.25 },
    { coefficients: [0.265625 + slope / 4, -0.1875 - slope, 0.75, -1], root: 0.25 },
  ];
  for (const { coefficients, root } of cases) {
    const { passes, told } = passCorner(coefficients, root);
    assert.deepEqual(passes, []);
    assert.equal(told.length, 1);
    const warning = told[0]!;
    assert.deepEqual([warning.kind, warning.severity], ["undecided", "warning"]);
    assert.ok((warning.value as number) > 0);
    const match = /between ([\d.eE+-]+) s and ([\d.eE+-]+) s/u.exec(warning.reason);
    assert.ok(match, warning.reason);
    const from = Number(match[1]);
    const to = Number(match[2]);
    assert.ok(from < to);
    assert.ok(from <= root + 1e-9 && root <= to + 1e-9, `${from}..${to} must enclose ${root}`);
    assert.ok(Math.abs((to - from) - (warning.value as number)) <= 1e-8);
  }
});

test("a corner that no step brings within its width is left without a second and told", () => {
  // 0.25 + (t - 0.25)^3 with a slope of 1e-12 passes 0.25 where Newton steps close only a third each time.
  const slope = 1e-12;
  const { passes, told } = passCorner([0.234375 - slope / 4, 0.1875 + slope, -0.75, 1], 0.25);
  assert.deepEqual(passes, []);
  assert.deepEqual(told.map(({ kind, severity }) => [kind, severity]), [["undecided", "warning"]]);
  // From just before the corner to the end of the way, where no step has gone.
  assert.ok((told[0]!.value as number) > 0.75 && (told[0]!.value as number) < 0.7501);
});

for (const [first, second, end] of [[3, 5, 10], [1.5000000000000002, 1.5000000000000004, 3]] as const)
  test(`a keyed change keeps both sides on its original clock at ${first}`, () => {
    const zero = { x: 0, y: 0, z: 0 };
    const at = (index: number) => atMoment(`key${index}`);
    const block = createBlockRig({ id: "cart", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    withTimed({
      ...TRIAL_SETTING, id: "cuts", end: at(3), bodies: [placeBody("cart", block, {}, true)],
      statements: [
        ...[0, first, second, end].map((time, i) => momentAt(`key${i}`, time)),
        {
          type: "path", id: "steps", during: spanOf(at(0), at(3)), pace: { type: "keyed" },
          course: {
            type: "points", frame: onBody("cart"), in: TRIAL_WORLD,
            points: [0, 1, 2, 3].map((x) => ({
              at: at(x), place: { ...zero, x }, velocity: zero,
              ...(x > 0 && { incoming: { place: { ...zero, x: x - 1 }, velocity: zero } }),
            })),
            attitude: {
              type: "keyed",
              keys: [0, 2, 3].map((i) => ({
                at: at(i), rotation: turnBy("y", i ? 90 : 0), rate: zero,
                ...(i === 2 && { incoming: { rotation: turnBy("y", 0), rate: zero } }),
              })),
            },
          },
        },
      ],
    }, ({ ways, schedule, staging }) => {
      const sample = (time: number, side: "left" | "right") => waysAt(ways, time, side)[0]!.at;
      const resolved = staging.statements[ways[0]!.way.statement]!;
      assert.deepEqual(Array.from(resolved.moments, (i) => schedule.seconds[i]),
        [0, end, 0, first, second, end, 0, second, end], JSON.stringify({ moments: [...resolved.moments], seconds: [...schedule.seconds] }));
      assert.deepEqual([...ways[0]!.bends], [0, first, second, end]);
      assert.equal(sample(first / 2, "right").position.x, 0);
      for (const [time, x] of [[first, 1], [second, 2], [end, 3]] as const) {
        assert.equal(sample(time, "left").position.x, x - 1);
        assert.equal(sample(time, "right").position.x, x);
      }
      assert.equal(sample(second, "left").rotation.y, 0);
      near(sample(second, "right").rotation.y, Math.SQRT1_2, 1e-14, "right rotation");
      const { place, attitude } = ways[0]!;
      assert.ok(attitude);
      const piece = standBodies({ staging, schedule })[0]!;
      const write = (turn: typeof attitude) => AutoMovieKinematicsMotionWriting.write({
        staging, schedule, events: [], loose: [], pieces: [{ ...piece, place, attitude: turn }],
      });
      const wrong = write({ ...attitude, times: Float64Array.of(0, first, end),
        coefficients: Float64Array.from([0, 0, 0, 1, 0, 1, 0, 0].flatMap((one) => [one, 0, 0, 0])) });
      assert.ok(!wrong.success);
      assert.equal(wrong.errors.length, 1);
      assert.match(wrong.errors[0]!.reason, /attitude/iu);
      const motion = acceptStaged(write(attitude));
      const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
      const requests = [end, first, second, 0, end].flatMap((time) =>
        (["right", "left"] as const).map((side) => ({ second: time, side, rates: true })));
      const batch = player.batch(requests);
      requests.forEach((request, i) => {
        const actual = player.read(request).bodies[0]!;
        assert.equal(actual.type, "present");
        assert.equal(actual.frames[0], sample(request.second, request.side).position.x);
        assert.deepEqual(batch[i]!.bodies[0], actual);
        const state = acceptStaged(AutoMovieKinematicsMotionPlaying.state({ motion, ...request }));
        assert.deepEqual(state.bodies[0]!.sample, actual);
      });
    });
  });

test.each([0.25, 0.5, 0.75])("a cancelled eased path keeps its planned clock up to %d s", (cut) => {
  const block = createBlockRig({ id: "cart", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const read = (until: number) => withTimed({
    ...TRIAL_SETTING, id: "trip", end: atMoment("end"), bodies: [placeBody("cart", block, {}, true)],
    statements: [
      momentAt("start", 0), momentAt("end", 1), momentAt("cut", until),
      {
        type: "group", id: "travel", until: atMoment("cut"),
        statements: [{
          type: "path", id: "way", during: spanOf(atMoment("../start"), atMoment("../end")), pace: { type: "eased" },
          course: {
            type: "points", frame: onBody("cart"), in: TRIAL_WORLD, attitude: { type: "free" },
            points: [0, 0.15].map((z) => ({ place: { x: 0, y: 0, z } })),
          },
        }],
      },
    ],
  }, ({ ways, schedule, staging }) => {
    const path = staging.statements[ways[0]!.way.statement]!;
    const edge = schedule.seconds[path.to]!;
    const { place, bends } = ways[0]!;
    assert.equal(place.times.at(-1), edge);
    assert.equal(bends.at(-1), edge);
    assert.ok(bends.subarray(0, -1).every((time) => time < edge));
    return { edge, samples: [cut / 2, cut].map((t) => waysAt(ways, t, "left")[0]!) };
  });
  const full = read(1);
  const stopped = read(cut);
  assert.equal(stopped.edge, cut);
  for (const [i, sample] of stopped.samples.entries()) {
    near(sample.at.position.z, full.samples[i]!.at.position.z, 1e-12, "prefix distance");
    near(sample.velocity.linear.z, full.samples[i]!.velocity.linear.z, 1e-12, "incoming speed");
  }
});

// A cancellation on either side of the middle key must keep the incoming
// velocity. The time of the cut belongs to the target list only once.
for (const cut of [0.7, 0.9, 1.2, 1.6])
  test(`a cancelled keyed way retains its incoming speed and target clock (cut ${cut})`, (): void => {
    const block = createBlockRig({ id: "cart", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const marks = [0.2, 0.9, 1.6];
    const point = (index: number) => atMoment(`../key${index}`);
    withTimed({
      ...TRIAL_SETTING, id: "journey", end: atMoment("key2"), bodies: [placeBody("cart", block, {}, true)],
      statements: [
        ...marks.map((time, i) => momentAt(`key${i}`, time)),
        momentAt("cut", cut),
        {
          type: "group", id: "ride", until: atMoment("cut"),
          statements: [{
            type: "path", id: "travel", during: spanOf(point(0), point(2)), pace: { type: "keyed" },
            course: {
              type: "points", frame: onBody("cart"), in: TRIAL_WORLD, attitude: { type: "free" },
              points: [0, 1.4, 2.8].map((z, i) => ({
                at: point(i), place: { x: 0, y: 0, z }, velocity: { x: 0, y: 0, z: 2 },
              })),
            },
          }],
        },
      ],
    }, ({ ways, staging, schedule }) => {
      const { way: { statement }, place, attitude } = ways[0]!;
      const wanted = [{ statement, target: 0, place, attitude }];
      const targets = targetSeconds({ schedule, wanted }, staging.statements[statement]!, statement);
      assert.deepEqual(targets, cut > 0.9 ? [0.2, 0.9, cut] : [0.2, cut]);
      for (const second of [cut, 0.45, cut]) {
        const sample = waysAt(ways, second, "left")[0]!;
        near(sample.at.position.z, 2 * (second - 0.2), 1e-12, "travelled metres");
        near(sample.velocity.linear.z, 2, 1e-12, "incoming metres per second");
      }
    });
  });

test("a keyed heading and bank turn at the original second after a delayed start", (): void => {
  const marks = [0.2, 0.9, 1.6];
  const at = (index: number) => atMoment(`k${index}`);
  const turn = (angle: number) => ({ keys: [0, angle, 0].map((value, index) => ({ at: at(index), value })) });
  const block = createBlockRig({ id: "block", half: { x: 1, y: 1, z: 1 }, mass: 3, sites: [] });
  withTimed({
    ...TRIAL_SETTING, id: "tilt", end: at(2), bodies: [placeBody("block", block, {}, true)],
    statements: [
      ...marks.map((time, index) => momentAt(`k${index}`, time)),
      {
        type: "path", id: "way", during: spanOf(at(0), at(2)), pace: { type: "keyed" },
        course: {
          type: "points", frame: onBody("block"), in: TRIAL_WORLD,
          points: marks.map((_, i) => ({ at: at(i), place: { x: 0, y: 0, z: i } })),
          attitude: {
            type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 },
            heading: turn(30), bank: turn(-10),
          },
        },
      },
    ],
  }, ({ ways }) => {
    const { attitude, bends } = ways[0]!;
    assert.ok(attitude);
    assert.deepEqual([...bends], marks);
    const knot = attitude.times.indexOf(0.9);
    assert.ok(knot > 0);
    const { x, y, z, w } = AutoMovieGeometryQuaternion.multiply(turnBy("y", 30), turnBy("z", -10));
    const expected: number[] = [x, y, z, w];
    const dot = expected.reduce((sum, value, index) => sum + value * attitude.coefficients[16 * knot + 4 * index]!, 0);
    assert.ok(Math.abs(Math.abs(dot) - 1) < 1e-10, JSON.stringify({ dot, knot }));
  });
});

/** Play a cart along points of a keyed way, 1.2 s and 2 s behind the begin and at a moment that never comes. */
const ride = (points: IAutoMovieStagingCoursePoints["points"], attitude: IAutoMovieStagingCoursePoints["attitude"] = { type: "free" }) => {
  const lost = neverComes("lost");
  const block = createBlockRig({ id: "cart", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  return withTimed({
    ...TRIAL_SETTING, id: "ride", end: atMoment("end"), bodies: [placeBody("cart", block, {}, true), lost.body],
    statements: [
      momentAt("begin", 0), momentAt("middle", 1.2), momentAt("end", 2), lost.event,
      {
        type: "path", id: "way", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "keyed" },
        course: { type: "points", frame: onBody("cart"), in: TRIAL_WORLD, attitude, points },
      },
    ],
  }, ({ ways, told }) => {
    const { place, attitude: turned } = ways[0]!;
    return { place, turned, told: told.map(({ segments, reason }) => ({ at: segments.slice(2).join("."), reason })) };
  });
};
const stop = (z: number, id?: string, x: number = 0) => ({ ...(id === undefined ? {} : { at: atMoment(id) }), place: { x, y: 0, z } });

test("points and attitude keys whose moments never come are told by their numbers, and the others are played", (): void => {
  const key = (id: string, axis: "x" | "y", angle: number) => ({ at: atMoment(id), rotation: turnBy(axis, angle) });
  const [begin, end] = [key("begin", "y", 0), key("end", "y", 30)];
  const others = ride([stop(0, "begin"), stop(2, "middle"), stop(3, "end")], { type: "keyed", keys: [begin, end] });
  const { place, turned, told } = ride(
    [stop(0, "begin"), stop(1, "lost", 1), stop(2, "middle"), stop(3, "end")], { type: "keyed", keys: [begin, key("lost", "x", 90), end] },
  );
  assert.deepEqual([place, turned, others.told], [others.place, others.turned, []]);
  assert.deepEqual(told.map(({ at }) => at), ["course.points.1", "course.attitude.keys.1"]);
  for (const { reason } of told) assert.match(reason, /never comes/);
});

test("a mark whose moment never comes is told by its number, and the way passes its place in its own time", (): void => {
  // The third point states no moment, so the way is laid by its length and the moments of the others are marks on it.
  const points = (id?: string) => [stop(0, "begin"), stop(1, id, 1), stop(2), stop(3, "middle"), stop(4, "end")];
  const others = ride(points());
  const { place, told } = ride(points("lost"));
  assert.deepEqual([place, others.told], [others.place, []]);
  assert.deepEqual(told.map(({ at }) => at), ["course.points.1"]);
  assert.match(told[0]!.reason, /never comes/);
});

test("a point that shares its second with another one is told by its number in the declaration", (): void => {
  // The times tell on their own that nothing lies between the two moments.
  const told = ride([stop(0, "begin"), stop(1, "middle"), stop(2, "middle", 1), stop(3, "end")]).told.filter(({ at }) => at !== "");
  assert.deepEqual(told.map(({ at }) => at), ["course.points.2"]);
  assert.match(told[0]!.reason,/^Point 2 .* like point 1,/);
});

test("a shortened keyed progress retains the speed and the distinct times of points and attitudes", (): void => {
  for (const [start, after] of [[0, 0.5 + Number.EPSILON], [4, 4.500000000000001]] as const) {
    const { progress, passes } = keyedProgress(
      { start, end: start + 0.8 }, 2, Float64Array.of(start + 0.5, start + 0.65, start + 1.5, start + 2),
      Float64Array.of(start + 0.45, start + 0.5, after, start + 2), Float64Array.of(0.25, 0.75),
    );
    assert.deepEqual([...passes], [start + 0.5]);
    assert.deepEqual([...progress.times], [start, start + 0.45, start + 0.5, after, start + 0.65, start + 0.8]);
    for (let i: number = 0; i < progress.times.length - 1; ++i)
      assert.deepEqual([...progress.coefficients.subarray(4 * i, 4 * i + 4)], [(progress.times[i]! - start) / 2, 0.5, 0, 0]);
  }
});

// The first key ends a translation and the last but one ends the turn.
// A second computed from a normalized progress is also a candidate for
// refinement. It must not add another target next to the declared event.
const evenly = (start: number, step: number) => Array.from({ length: 6 }, (_, i) => start + i * step);
for (const [name, marks, axis, angle] of [
  ["arm", evenly(0, 0.35), "y", 22.5], ["rail", evenly(0, 0.7), "x", -10],
  ["dial", evenly(2, 0.35), "z", 15], ["carrier", evenly(0, 0.25), "y", -22.5],
  // A 0.9 s key does not round-trip through 0.7 s since an origin of 0.2 s.
  ["wheel", [0.2, 0.9, 1.6, 2.3, 3, 3.7], "x", 10],
] as const)
  for (const sharp of [false, true])
    test(`keyed travel preserves the clock of a place and turn (${name}, corners ${sharp})`, (): void => {
      const at = (index: number) => atMoment(`k${index}`);
      const block = createBlockRig({ id: name, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
      withTimed({
        ...TRIAL_SETTING, id: "turn", end: at(5), bodies: [placeBody(name, block, {}, true)],
        statements: [
          ...marks.map((time, index) => momentAt(`k${index}`, time)),
          {
            type: "path", id: "way", during: spanOf(at(0), at(5)), pace: { type: "keyed" },
            course: {
              type: "points", frame: onBody(name), in: TRIAL_WORLD,
              points: marks.map((_, i) => ({
                at: at(i), place: { x: 0, y: i === 0 ? 0 : -0.2, z: 0 },
                corner: sharp && (i === 1 || i === 4),
              })),
              attitude: {
                type: "keyed", keys: marks.map((_, i) => ({
                  at: at(i), rotation: turnBy(axis, angle * Math.min(i, 4)),
                })),
              },
            },
          },
        ],
      }, (timed) => {
        const played = timed.ways[0]!;
        const { way, place, attitude, passes } = played;
        assert.equal(way.laid, null);
        assert.ok(way.moments);
        assert.ok(attitude);
        const declared = [played.interval.start, ...Array.from(way.moments, (moment) => timed.schedule.seconds[moment]!)];
        assert.deepEqual(declared, marks);
        assert.deepEqual([...played.bends], marks);
        const wanted = [{
          statement: way.statement, target: 0, place, attitude,
          ...(passes?.length ? { bends: passes } : {}),
        }];
        const targets = targetSeconds({ schedule: timed.schedule, wanted }, timed.staging.statements[way.statement]!, way.statement);
        assert.deepEqual({
          atRest: place.times.includes(marks[1]!),
          turned: attitude.times.includes(marks[4]!),
          corners: [...(passes ?? [])],
          targets,
        }, {
          atRest: true, turned: true, corners: sharp ? [marks[1], marks[4]] : [], targets: marks,
        }, JSON.stringify({ marks, place: [...place.times], turn: [...attitude.times], targets, corners: [...(passes ?? [])] }));
      });
    });
