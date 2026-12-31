import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagedMotion, IAutoMovieStagingNumber } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsFramePlaying } from "../../services/AutoMovieKinematicsFramePlaying";
import { carryMotion } from "../test/carryMotion";
import { refuseStaged } from "../test/refuseStaged";
import { StagedMoments } from "./StagedMoments";

const body: IAutoMovieFrameReference = { type: "body", body: "body-0" };
const held = (at: IAutoMovieInstantReference): IAutoMovieFrameReference => ({ type: "held", frame: body, at });
const lift = (pass: number): IAutoMovieInstantReference => ({ type: "instant", id: "lift", pass });

test("two cycles cannot name the same held frame even when only one has the pass", () => {
  const base = carryMotion(7);
  const times = [
    { statement: { path: ["walk", "lift"], passes: [0] }, second: 0.3 },
    { statement: { path: ["hop", "lift"], passes: [0] }, second: 0.7 },
    { statement: { path: ["hop", "lift"], passes: [1] }, second: 1.7 },
  ];
  const alone = AutoMovieKinematicsFramePlaying.prepare({ motion: base, frames: [body], tolerance: 0.001 });
  for (const instants of [times, [...times].reverse()]) {
    const answer = AutoMovieKinematicsFramePlaying.prepare({
      motion: { ...base, instants },
      frames: [held(lift(0)), body, held(lift(-1)), held(lift(1))], tolerance: 0.001,
    });
    assert.deepEqual(refuseStaged(answer).map(({ kind, segments }) => [kind, segments]),
      [0, 2, 3].map((index) => ["ambiguous", ["frames", index, "at", "id"]]));
    for (const second of [1.5, 0.2])
      assert.deepEqual(answer.value!.read({ second }), [null, ...alone.value!.read({ second }), null, null]);
  }
});

test("the name of a group belongs to its cycle before the edge or inner name is read", () => {
  const base = carryMotion(7);
  const report = AutoMovieGeometryRigReadingOperations.openReport("moments");
  const moments = new StagedMoments({
    ...base,
    instants: [{ statement: { path: ["walk", "left", "lift"], passes: [0] }, second: 0.3 }],
    events: [{ ...base.events[0]!, kind: "begin", statement: { path: ["hop", "left", "land"], passes: [0] } }],
  }, report);
  assert.equal(moments.number({ type: "instant", id: "left/lift", pass: -1 }, []), -1);
  assert.equal(moments.number({ type: "edge", statement: "left/land", side: "begin", pass: 0 }, []), -1);
  assert.deepEqual(report.errors.map(({ kind }) => kind), ["ambiguous", "ambiguous"]);
});

test("a cycle behind an outer group is outside the reader's scope", () => {
  const base = carryMotion(7);
  const report = AutoMovieGeometryRigReadingOperations.openReport("moments");
  const moments = new StagedMoments({
    ...base,
    groups: ["walk", "hop"].map((id) => ({
      statement: { path: ["act", id], passes: [] }, interval: base.interval,
    })),
    instants: ["walk", "hop"].map((id) => ({
      statement: { path: ["act", id, "lift"], passes: [0] }, second: 0.3,
    })),
  }, report);
  assert.equal(moments.number({ type: "instant", id: "walk/lift", pass: 0 }, []), -1);
  assert.deepEqual(report.errors.map(({ kind }) => kind), ["reference"]);
});

test("a pass is named through the groups around its cycle, and what stands beside the passes is not", () => {
  const base = carryMotion(7);
  const report = AutoMovieGeometryRigReadingOperations.openReport("moments");
  const moments = new StagedMoments({
    ...base,
    groups: [["act"], ["act", "walk"], ["act", "hop"]].map((path) => ({
      statement: { path, passes: [] }, interval: base.interval,
    })),
    instants: [
      { statement: { path: ["act", "walk", "lift"], passes: [0] }, second: 0.3 },
      { statement: { path: ["act", "walk", "lift"], passes: [1] }, second: 0.7 },
      { statement: { path: ["act", "walk", "ready"], passes: [-1] }, second: 0.1 },
      { statement: { path: ["act", "hop", "left", "land"], passes: [0] }, second: 0.5 },
    ],
  }, report);
  const second = (id: string, pass: number) => moments.seconds[moments.number({ type: "instant", id, pass }, [])];
  assert.deepEqual([second("act/lift", 0), second("act/lift", -1), second("act/left/land", 0)], [0.3, 0.7, 0.5]);
  assert.deepEqual(report.errors, []);
  assert.deepEqual([second("act/ready", -1), second("lift", 0)], [undefined, undefined]);
  assert.deepEqual(report.errors.map(({ kind }) => kind), ["reference", "reference"]);
});

test("a number that only a staging knows leaves a moment of a motion out, told at its place", () => {
  const report = AutoMovieGeometryRigReadingOperations.openReport("moments");
  const moments = new StagedMoments({
    ...carryMotion(7), instants: [{ statement: { path: ["lift"], passes: [] }, second: 0.3 }],
  }, report);
  const named = (offset: IAutoMovieStagingNumber) => moments.number({ type: "instant", id: "lift", offset }, ["at"]);
  assert.equal(moments.seconds[named({ type: "sum", terms: [{ value: 0.2, factor: 0.5 }] })], 0.4);
  assert.equal(named({ type: "drawn", law: "even", mean: 0.1, deviation: 0.1, per: "occurrence" }), -1);
  assert.deepEqual(report.errors.map(({ kind, segments }) => [kind, segments]), [["unsupported", ["at", "offset"]]]);
});

test.each([1, 32, 64])("the reader indexes %i passes once and reads in either direction", (count) => {
  let reads = 0;
  const instants: IAutoMovieStagedMotion["instants"] = Array.from({ length: count }, (_, pass) => ({
    get statement() {
      ++reads;
      return { path: ["walk", "lift"], passes: [pass] };
    },
    second: (pass + 1) / count,
  }));
  const report = AutoMovieGeometryRigReadingOperations.openReport("moments");
  const moments = new StagedMoments({ ...carryMotion(7), instants }, report);
  assert.equal(reads, 0);
  for (let pass = 0; pass < count; ++pass) {
    assert.equal(moments.seconds[moments.number(lift(pass), [])], (pass + 1) / count);
    assert.equal(moments.seconds[moments.number(lift(-1 - pass), [])], (count - pass) / count);
  }
  assert.deepEqual(report.errors, []);
  assert.equal(reads, count);
});
