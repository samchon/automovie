import type { IAutoMovieResolvedFrame, IAutoMovieStagedEvent } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { GROUND_RIG } from "../test/GROUND_RIG";
import { relateBodies } from "../test/relateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { writeEvents } from "./writeEvents";

test.each([8, 16])("rejected impacts leave the relation address unread across %i writes", (count) => {
  const on = (body: number): IAutoMovieResolvedFrame => ({
    type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN,
  });
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: GROUND_RIG }, { rig: GROUND_RIG, id: "box" }],
    relations: [{ id: "lands", a: on(0), b: on(1) }], end: 1,
  });
  let paths = 0;
  const statements = staging.statements.map((one) => ({
    ...one, address: { get path() { ++paths; return ["lands"]; }, passes: [] },
  }));
  const impact: IAutoMovieStagedEvent = {
    statement: { path: ["lands"], passes: [] }, second: 2, kind: "impact", bodies: Int32Array.of(0, 1),
    relation: -1, normal: null, point: null, impulse: null, speed: 1,
  };
  let errors = 0;
  const write = (impacts: readonly IAutoMovieStagedEvent[]) => writeEvents(
    { ...staging, statements }, schedule, { start: 0, end: 1 }, impacts, Int32Array.of(0), () => { ++errors; },
  );
  for (let i = 0; i < count; ++i) {
    const events = write([impact, { ...impact, kind: "change", second: 0.5 }]);
    assert.deepEqual(events.map(({ kind }) => kind), ["begin"]);
  }
  assert.deepEqual([errors, paths], [count * 2, 0]);
  assert.equal(write([impact, { ...impact, second: 0.5 }]).at(-1)?.relation, 0);
});

test("an impact names a relation by its path and pass in either field order", () => {
  const on = (body: number): IAutoMovieResolvedFrame => ({
    type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN,
  });
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: GROUND_RIG }, { rig: GROUND_RIG, id: "box" }],
    relations: [0, 1].map((from) => ({ id: "lands", a: on(0), b: on(1), from, to: from + 1 })),
    end: 2,
  });
  const path = ["steps", "lands"];
  const statements = staging.statements.map((one, pass) => ({
    ...one, address: { path, passes: [pass] },
  }));
  const impacts = [
    { passes: [0], path }, { path, passes: [0] }, { passes: [1], path },
    { passes: [2], path }, { passes: [1], path: ["other", "lands"] },
  ].map((statement, index): IAutoMovieStagedEvent => ({
    statement, second: index * 0.5, kind: "impact", bodies: Int32Array.of(0, 1), relation: -1,
    normal: null, point: null, impulse: null, speed: 1,
  }));
  const events = writeEvents(
    { ...staging, statements }, schedule, { start: 0, end: 2 }, impacts,
    Int32Array.of(0, 1), (finding) => assert.fail(finding.reason),
  );
  assert.deepEqual(events.filter(({ kind }) => kind === "impact"),
    impacts.map((impact, index) => ({ ...impact, relation: [0, 0, 1, -1, -1][index] })));
  assert.ok(impacts.every(({ relation }) => relation === -1));
});

test("a replacement covers only the named bodies of its own moment", () => {
  const { staging, schedule } = relateBodies({
    bodies: ["named", "arrives", "leaves", "also"].map((id) => ({ rig: GROUND_RIG, id })),
    changes: [{ id: "change", second: 1, bodies: [0, 0, 3] }],
    instants: { other: 1 }, relations: [], end: 2,
  });
  const [other, change] = staging.statements;
  for (const moment of [change!.from, other!.from]) {
    const bodies = staging.bodies.map((one, i) =>
      (i < 2 ? { ...one, from: moment } : { ...one, to: moment }));
    const events = writeEvents(
      { ...staging, bodies }, schedule, { start: 0, end: 2 }, [], Int32Array.of(-1, -1),
      (finding) => assert.fail(finding.reason),
    );
    assert.ok(events.every(({ second }) => second === 1));
    assert.deepEqual(events.filter(({ kind }) => kind === "change")
      .map(({ statement, bodies }) => [statement.path[0], ...bodies]),
    moment === change!.from
      ? [["change", 0, 3], ["change", 1], ["change", 2]]
      : [["change", 0, 3], ["other", 0], ["other", 1], ["other", 2], ["other", 3]]);
  }
});

test("an environment state set writes a change event at its solved instant", () => {
  const { staging, schedule } = relateBodies({
    bodies: [{ rig: GROUND_RIG, id: "floor" }],
    instants: { cue: 0.6 }, relations: [], end: 2,
  });
  const cue = staging.statements[0]!;
  const setStatement: typeof staging.statements[number] = {
    address: { path: ["switch"], passes: [] },
    statement: {
      type: "set",
      id: "switch",
      occurrence: ["room", "table"],
      axis: "layout",
      to: "cleared",
      at: { type: "instant", id: "cue" },
    },
    from: cue.from,
    to: cue.from,
    cuts: new Int32Array(0),
    moments: Int32Array.of(cue.from),
    frames: [],
    coordinates: [],
    sets: [],
    bodies: new Int32Array(0),
    statements: new Int32Array(0),
    rank: null,
  };
  const nextStaging = { ...staging, statements: [...staging.statements, setStatement] };
  const runAt = (second: number) => {
    const seconds = Float64Array.from(schedule.seconds);
    seconds[cue.from] = second;
    return writeEvents(
      nextStaging,
      { ...schedule, seconds },
      { start: 0, end: 2 },
      [],
      Int32Array.of(-1, -1),
      (finding) => assert.fail(finding.reason),
    );
  };
  const first = runAt(0.6).filter(({ kind }) => kind === "change");
  assert.deepEqual(first.map(({ second, statement, bodies, relation }) => [second, statement.path, Array.from(bodies), relation]), [
    [0.6, ["switch"], [], -1],
  ]);
  const shifted = runAt(1.0).filter(({ kind }) => kind === "change");
  assert.deepEqual(shifted.map(({ second, statement, bodies, relation }) => [second, statement.path, Array.from(bodies), relation]), [
    [1.0, ["switch"], [], -1],
  ]);
});
