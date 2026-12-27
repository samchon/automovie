import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieResolvedStatement, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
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
