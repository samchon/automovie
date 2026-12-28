import type { IAutoMovieResolvedPieces, IAutoMovieResolvedSpan } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { standCurve } from "../curve-writing/standCurve";
import { EXCAVATOR_RIG } from "../test/EXCAVATOR_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { stageBases } from "../test/stageBases";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { findRequirements } from "./findRequirements";
import { keepAnswers } from "./keepAnswers";
import { movingFrame } from "./movingFrame";
import { prepareHeldReads } from "./prepareHeldReads";
import { shareSpans } from "./shareSpans";

/** Independent performers missing the same bound at the same time. */
function movement(count: number) {
  const bodies = Array.from({ length: count }, (_, i) => ({
    rig: drawChain(`actor-${i}`, [{ length: 0.2 }]),
  }));
  const { staging, seconds } = stateBodies({
    bodies,
    statements: bodies.map((_, i) => ({
      type: "goal",
      id: `hold-${i}`,
      when: spanOf(atMoment("start"), atMoment("last")),
      aim: {
        type: "frame",
        in: { type: "world" },
        frame: onBody(`actor-${i}`),
        hold: { x: { type: "bounded", least: 1, most: 2 } },
      },
    })),
    instants: { start: 0, last: 10 },
  });
  const interval = { start: 0, end: 10 };
  const pieces = bodies.map((_, body): IAutoMovieResolvedPieces => ({
    body, interval, holder: -1,
    place: standCurve("place", [0, 0, 0], interval),
    attitude: standCurve("attitude", [0, 0, 0, 1], interval),
    coordinates: [null],
    still: new Float64Array(1),
  }));
  const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
  return {
    staging, schedule: { seconds, phases: [], missed: [] }, reads, pieces,
    masses: [], clearances: [], wanted: [], interval, last: null, tracks: [],
  };
}

function countReads<T>(list: readonly T[], read: () => void): readonly T[] {
  return new Proxy(list, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) read();
      return Reflect.get(target, key, receiver);
    },
  });
}

test.each([24, 48])("checking %i wishes shares the index of one movement", (count) => {
  const props = movement(count);
  let reads = 0;
  const watched = { ...props, pieces: countReads(props.pieces, () => ++reads) };
  const answer = findRequirements(watched, keepAnswers(watched), prepareHeldReads(watched));
  assert.deepEqual(answer, findRequirements(props, keepAnswers(props), prepareHeldReads(props)));
  assert.equal(answer.filter((one) => one.violations.length > 0).length, count);
  assert.ok(reads >= count && reads <= 6 * count, String(reads));
});

test.each([24, 48])("reading a moving frame among %i bodies skips unrelated pieces", (count) => {
  const props = movement(count);
  let reads = 0;
  const frame = props.staging.statements.flatMap((one) => one.frames)
    .find((one) => one.type === "fixed" && one.body === count - 1)!;
  const way = movingFrame({ ...props, pieces: countReads(props.pieces, () => ++reads) }, frame);
  const made = reads;
  for (let i = 0; i < count; ++i) {
    const value = way.read(i / count, i % 2 ? "left" : "right");
    assert.ok(typeof value !== "string");
    assert.deepEqual(value.at.position, { x: 0, y: 0, z: 0 });
  }
  assert.ok(made >= count && reads === made, String(reads - made));
});

test.each([24, 48])("sharing %i spans gathers statements and ties by what is open", (count) => {
  const rigs = Array.from({ length: count }, () => EXCAVATOR_RIG);
  const staged = stageBases(
    rigs, rigs.map(() => []),
    rigs.map((_, body) => ({ body, from: 0, to: 10, keys: [[0, [{ of: "boom", value: 0 }]]] })),
    10, rigs.map((_, body) => ({ body, from: 5, of: "boom", least: 20 })),
  );
  const props = { ...staged, pieces: acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...staged, carried: [] })) };
  const boom = props.staging.bodies[0]!.rig.coordinates.findIndex(({ of }) => of === "boom");
  let statements = 0;
  let ties = 0;
  let intervals = 0;
  const staging = {
    ...props.staging,
    statements: countReads(props.staging.statements, () => ++statements),
    bodies: props.staging.bodies.map((one) => ({
      ...one,
      rig: { ...one.rig, get couplings() {
        ++ties;
        return one.rig.couplings;
      } },
    })),
  };
  const spans = rigs.map((_, body): IAutoMovieResolvedSpan => ({
    get interval() {
      ++intervals;
      return { start: 4, end: 6 };
    },
    violated: { start: 5, end: 5 },
    violations: new Int32Array(), statements: new Int32Array(),
    worst: 5, seconds: Float64Array.of(5),
    unknowns: [{ body, root: false, coordinates: Int32Array.of(boom) }],
  }));
  const answer = shareSpans({ ...props, staging, spans, violations: [] });
  const counts = { statements, ties, intervals };
  assert.deepEqual(answer, shareSpans({ ...props, spans, violations: [] }));
  assert.equal(answer.filter((one) => one.type === "copy").length, count - 1, JSON.stringify(counts));
  assert.ok(statements > 0 && ties > 0 && counts.intervals > 0 &&
    statements <= 16 * count && ties <= 8 * count && counts.intervals <= 20 * count, JSON.stringify(counts));
});
