import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsFramePlaying as Frames } from "../../services/AutoMovieKinematicsFramePlaying";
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
  const alone = Frames.prepare({ motion: base, frames: [body], tolerance: 0.001 });
  for (const instants of [times, [...times].reverse()]) {
    const answer = Frames.prepare({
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
  const report = Reading.openReport("moments");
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
  const report = Reading.openReport("moments");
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

test.each([1, 32, 64])("the reader indexes %i passes once and reads in either direction", (count) => {
  let reads = 0;
  const instants: IAutoMovieStagedMotion["instants"] = Array.from({ length: count }, (_, pass) => ({
    get statement() {
      ++reads;
      return { path: ["walk", "lift"], passes: [pass] };
    },
    second: (pass + 1) / count,
  }));
  const report = Reading.openReport("moments");
  const moments = new StagedMoments({ ...carryMotion(7), instants }, report);
  assert.equal(reads, 0);
  for (let pass = 0; pass < count; ++pass) {
    assert.equal(moments.seconds[moments.number(lift(pass), [])], (pass + 1) / count);
    assert.equal(moments.seconds[moments.number(lift(-1 - pass), [])], (count - pass) / count);
  }
  assert.deepEqual(report.errors, []);
  assert.equal(reads, count);
});
