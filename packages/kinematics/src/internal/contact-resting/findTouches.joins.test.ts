import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieResolvedStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { findTouches } from "./findTouches";

test("a relation is read once for all pairs that meet, and a pair that it holds is left out", (): void => {
  const rig = createBlockRig({ id: "piece", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const life: IAutoMovieMotionInterval = { start: 0, end: 1 };
  const timed: ITimed = timeStaging({
    ...TRIAL_SETTING, id: "lanes", end: atMoment("end"),
    bodies: Array.from({ length: 6 }, (_, i) => ({ ...placeBody(`piece${i}`, rig), fixed: i % 2 === 1 })),
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      ...[0, 2, 4].map((i) => ({
        type: "meeting" as const, id: `lane${i}`, during: spanOf(atMoment("begin")), law: { type: "stick" as const },
        a: { bodies: [`piece${i}`] }, b: { bodies: [`piece${i + 1}`] },
      })),
      { type: "relation", id: "held", during: spanOf(atMoment("begin"), atMoment("end")), a: onBody("piece4"), b: onBody("piece5"), meet: "frames", hold: {} },
    ],
  });
  const { statements } = timed.staging;
  let reads: number = 0;
  // Only its time asks for the last moment of a relation.
  const watched: readonly IAutoMovieResolvedStatement[] = statements.map((one) =>
    one.statement.type === "relation" ? { ...one, get to() { reads += 1; return one.to; } } : one);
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
      gap: -0.0025, answer: "below", interval: { start: 0.75, end: 1 }, missing: null, least: -0.05, worst: 1,
    },
  }));
  const { fresh } = findTouches({ ...timed, staging: { ...timed.staging, statements: watched } }, {
    pieces, measured, begin: 0, counts: new Map(), touches: [], write: (): null => null, ends: (): Float64Array => new Float64Array(6).fill(1),
  });
  assert.deepEqual(fresh.map(({ touch: { a, b } }) => [a.body, b.body]), [[0, 1], [2, 3]]);
  assert.equal(reads, 1);
});
