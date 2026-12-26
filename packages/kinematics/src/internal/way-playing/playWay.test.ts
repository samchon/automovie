import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieStagingCoursePoints } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { targetSeconds } from "../least-work/targetSeconds";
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
import { waysAt } from "./waysAt";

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
