import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieResolvedStatement, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { addressKey } from "../staging-reading/addressKey";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IFoundTouch } from "./IFoundTouch";
import { findTouches } from "./findTouches";

const closing = (from: string): IAutoMovieStagingStatement => ({
  type: "goal", id: "closes", when: spanOf(atMoment(from), atMoment("end")),
  aim: { type: "measure", measure: { type: "clearance", a: { bodies: ["piece4"] }, b: { bodies: ["piece5"] } }, within: { most: 0 } },
});
const holding: IAutoMovieStagingStatement = {
  type: "relation", id: "held", during: spanOf(atMoment("begin"), atMoment("end")), a: onBody("piece4"), b: onBody("piece5"), meet: "frames", hold: {},
};

/** The block is `above` metres under the still one then, centre to centre. Their faces touch at 0.2 m. */
const striking = (at: string, above: number): IAutoMovieStagingStatement => ({
  type: "goal", id: "strikes", when: { type: "moment", at: atMoment(at) },
  aim: { type: "frame", frame: onBody("piece4"), in: offsetFrom(onBody("piece5"), { x: 0, y: -above, z: 0 }) },
});

// Each block meets its still one at 0.5 s.
test.each<readonly [string, IAutoMovieStagingStatement, number, number | null]>([
  ["a relation is read once for all pairs that meet, and a pair that it holds is left out", holding, 2, null],
  ["a pair that a goal already keeps without a gap is no strike", closing("early"), 2, null],
  ["a gap closes after contact but before the penetration exceeds its allowance", closing("near"), 3, 0.51],
  ["a pair that strikes before a goal closes it is found", closing("late"), 3, null],
  ["a pair that crosses just after its goal still needs a contact", striking("near", 0.2000117), 3, 0.499883],
  ["a pair that crosses just before its goal strikes once", striking("near", 0.1999883), 2, 0.500117],
  ["a pair that crosses 0.002 m before a goal lets it strike has that strike alone", striking("soon", 0.198), 2, null],
  ["a pair that crosses 0.01 m before a goal lets it strike is found", striking("late", 0.19), 3, null],
])("%s", (_name, joining, strikes, near): void => {
  const rig = createBlockRig({ id: "piece", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const life: IAutoMovieMotionInterval = { start: 0, end: 1 };
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "lanes", end: atMoment("end"),
    bodies: Array.from({ length: 6 }, (_, i) => ({ ...placeBody(`piece${i}`, rig), fixed: i % 2 === 1 })),
    statements: [
      momentAt("begin", 0), momentAt("early", 0.4), momentAt("soon", 0.52), momentAt("late", 0.6), momentAt("end", 1),
      ...(near === null ? [] : [momentAt("near", near)]),
      ...[0, 2, 4].map((i) => ({
        type: "meeting" as const, id: `lane${i}`, during: spanOf(atMoment("begin")), law: { type: "solid" as const },
        a: { bodies: [`piece${i}`] }, b: { bodies: [`piece${i + 1}`] },
      })),
      joining,
    ],
  });
  const { statements } = timed.staging;
  let reads: number = 0;
  // Only its time asks for the last moment of what joins.
  const watched: readonly IAutoMovieResolvedStatement[] = statements.map((one) =>
    one.statement.id === joining.id ? { ...one, get to() { reads += 1; return one.to; } } : one);
  // In each of three lanes one block rises by 0.1 m/s under a still one, 0.05 m below its face.
  const pieces: readonly IAutoMovieResolvedPieces[] = timed.staging.bodies.map((_, body) => ({
    body, interval: life, holder: -1, coordinates: [], still: new Float64Array(0), attitude: standCurve("attitude", [0, 0, 0, 1], life),
    place: {
      kind: "place", width: 3, times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(Math.floor(body / 2), 0, 0, 0, body % 2 === 0 ? -0.25 : 0, body % 2 === 0 ? 0.1 : 0, 0, 0, 0, 0, 0, 0),
    },
  }));
  const measured = [0, 2, 4].map((body): AutoMovieKinematicsClearanceMeasuring.IMeasured => ({
    away: false, yields: null, clearance: {
      statement: statements.findIndex(({ statement }) => statement.id === `lane${body}`), a: { body, link: 0 }, b: { body: body + 1, link: 0 },
      gap: -0.0025, answer: "below", interval: { start: 0.55, end: 1 }, missing: null, least: -0.05, worst: 1,
    },
  }));
  const { fresh } = findTouches({ ...timed, staging: { ...timed.staging, statements: watched } }, {
    pieces, measured, begin: 0, counts: new Map(), touches: [], write: (): null => null, ends: (): Float64Array => new Float64Array(6).fill(1),
  });
  assert.deepEqual(fresh.map(({ touch: { a, b } }) => [a.body, b.body]), [[0, 1], [2, 3], [4, 5]].slice(0, strikes));
  if (joining.type === "relation") assert.equal(reads, 1);
  if (strikes === 2 && (joining.id === "closes" || joining.type === "relation")) {
    // A one-sided goal alone has no lower bound. Explicitly moving the first
    // side must still stop its penetration. A relation keeps both together.
    const directed = statements.map((one): IAutoMovieResolvedStatement =>
      one.statement.id === "lane4" && one.statement.type === "meeting"
        ? { ...one, statement: { ...one.statement, law: { type: "solid", depth: 0, moves: "a" } } }
        : one);
    const pair = measured[2]!.clearance;
    for (const reverse of [false, true]) {
      const result = findTouches({ ...timed, staging: { ...timed.staging, statements: directed } }, {
        pieces, begin: 0, counts: new Map(), touches: [], write: () => null, ends: () => new Float64Array(6).fill(1),
        measured: [{ ...measured[2]!, clearance: {
          ...pair, gap: 0, a: reverse ? pair.b : pair.a, b: reverse ? pair.a : pair.b,
        } }],
      });
      assert.equal(result.fresh.length, joining.type === "relation" ? 0 : 1);
      if (joining.type !== "relation") {
        const { touch } = result.fresh[0]!;
        assert.equal(touch.a.body, 4);
        assert.ok(Math.abs(touch.second - 0.5) <= TRIAL_SETTING.tolerance.time);
      }
    }
  }
  if (near === 0.51) {
    const { staging, schedule } = timed;
    const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) });
    assert.ok(prepared.success);
    const actual = AutoMovieKinematicsClearanceMeasuring.measure({
      staging, schedule, pieces, moving: [{ body: 4, interval: life }], later: [], last: null, prepared: prepared.value,
    });
    assert.ok(actual.success);
    const last = measured[2]!.clearance;
    const below = actual.value.filter(({ clearance }) => clearance.statement === last.statement && clearance.answer === "below");
    assert.ok(below.some(({ clearance }) => clearance.interval.start > near));
    for (const inputs of [below, [measured[2]!], [{ ...measured[2]!, clearance: { ...last, a: last.b, b: last.a } }]]) {
      const found = findTouches(timed, {
        pieces, measured: inputs, begin: 0, counts: new Map(), touches: [], write: () => null, ends: () => new Float64Array(6).fill(1),
      });
      assert.equal(found.fresh.length, 1);
      assert.equal(found.next?.touches.length, 1);
      const { touch, remains } = found.fresh[0]!;
      assert.deepEqual([touch.a.body, touch.b.body, remains.value], [4, 5, 0.1]);
      assert.ok(Math.abs(touch.second - 0.5) <= TRIAL_SETTING.tolerance.time);
    }
  }
});

test("a second corner belongs to its crossing, even if a goal closes the gap before the deepest overlap", () => {
  const interval = { start: 0, end: 1 };
  const plate = createBlockRig({ id: "plate", half: { x: 1, y: 0.125, z: 1 }, mass: null, sites: [] });
  const bar = createBlockRig({ id: "bar", half: { x: 0.125, y: 0.0625, z: 0.0625 }, mass: 1, sites: [] });
  const fixed = { holder: -1, interval, coordinates: [], still: new Float64Array(0) };
  // With q = -(t-1/4)(t-1/2), turn by 2 atan(q) about Z and raise the centre by q/4.
  // The left edge stays at or above the plane. The right edge comes through it
  // at 1/2 s with speed 1/8 m/s, then sinks more than 5 cm.
  const pieces: readonly IAutoMovieResolvedPieces[] = [
    { ...fixed, body: 0, place: standCurve("place", [0, -0.125, 0], interval), attitude: standCurve("attitude", [0, 0, 0, 1], interval) },
    {
      ...fixed, body: 1,
      place: {
        kind: "place", width: 3, times: Float64Array.of(0, interval.end),
        coefficients: Float64Array.of(0, 0, 0, 0, 0.03125, 0.1875, -0.25, 0, 0, 0, 0, 0),
      },
      attitude: {
        kind: "attitude", width: 4, times: Float64Array.of(0, interval.end),
        coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, -0.125, 0.75, -1, 0, 1, 0, 0, 0),
      },
    },
  ];
  for (const [from, to, crosses] of [[0.51, 0.875, true], [0.49, 0.51, false], [0.49, 0.875, false]] as const) {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "edge", end: atMoment("end"),
      bodies: [placeBody("plate", plate, {}, true), placeBody("bar", bar)],
      statements: [
        momentAt("begin", 0), momentAt("from", from), momentAt("to", to), momentAt("end", interval.end),
        { type: "meeting", id: "hit", during: spanOf(atMoment("begin")), law: { type: "solid" },
          a: { bodies: ["plate"] }, b: { bodies: ["bar"] } },
        { type: "goal", id: "closed", when: spanOf(atMoment("from"), atMoment("to")),
          aim: { type: "measure", measure: { type: "clearance", a: { bodies: ["plate"] }, b: { bodies: ["bar"] } }, within: { most: 0 } } },
      ],
    });
    const statement = timed.staging.statements.findIndex((entry) => entry.statement.type === "meeting");
    const point = (body: number, y: number): IFoundTouch["a"] => ({
      type: "fixed", body, link: 0, site: -1,
      transform: { position: { x: -0.125, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const previous: IFoundTouch = {
      meeting: addressKey(timed.staging.statements[statement]!.address), moment: null,
      second: 0.25, until: null, outside: "a", a: point(0, 0.125), b: point(1, -0.0625),
    };
    for (const reverse of [false, true]) {
      const a = { body: reverse ? 1 : 0, link: 0 };
      const b = { body: reverse ? 0 : 1, link: 0 };
      const look = (begin: number, touches: readonly IFoundTouch[]) => findTouches(timed, {
        pieces, begin, touches, counts: new Map(), write: () => null, ends: () => Float64Array.of(interval.end, interval.end),
        measured: [{ away: false, yields: null, clearance: {
          statement, a, b, gap: -0.0025, answer: "below", interval: { start: 0.625, end: 0.75 },
          missing: null, least: -0.06009615384615385, worst: 0.75,
        } }],
      });
      const found = look(0.25, [previous]);
      assert.equal(found.fresh.length, crosses ? 1 : 0);
      if (!crosses) continue;
      const { touch, remains } = found.fresh[0]!;
      assert.ok(Math.abs(touch.second - 0.5) <= TRIAL_SETTING.tolerance.time);
      assert.ok(Math.abs(touch.b.transform.position.x - 0.125) <= TRIAL_SETTING.tolerance.distance);
      // At the crossing q' = -1/4 and q'' = -2. Over one millisecond
      // the edge's normal acceleration stays below 2 m/s squared.
      assert.ok(Math.abs(remains.value - 0.125) <= 2 * TRIAL_SETTING.tolerance.time);
      assert.deepEqual(look(0.55, [previous]).fresh, []);
      assert.deepEqual(look(0.25, [previous, { ...touch, outside: "a" }]).fresh, []);
    }
  }
});
