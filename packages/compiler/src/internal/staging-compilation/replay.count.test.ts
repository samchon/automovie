import type { IAutoMovieStaging } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../records/createDatabase";
import { query } from "../test/query";
import { read } from "../test/read";
import { sequence } from "../test/sequence";
import { atMoment } from "../test/trial/atMoment";
import { stageLimbWalk } from "../test/trial/stageLimbWalk";

test("a missing member, its addition and its removal invalidate only dependent reads", () => {
  const db = createDatabase();
  const reads: string[] = [];
  const lookup = query(db, "sequenceName", (context, id) => {
    reads.push(id);
    return context.member("sequence", id)?.field("name")?.value ?? null;
  });
  const names = query(db, "twoNames", (context) =>
    ["a", "b"].map((id) => lookup(context, id)));
  const first = sequence("a", "first");
  const second = sequence("b", "second");
  try {
    for (const [declarations, expected, changed] of [
      [[first], ["first", null], ["a", "b"]],
      [[first, sequence("c")], ["first", null], []],
      [[first, second], ["first", "second"], ["b"]],
      [[first, sequence("b", "other")], ["first", "other"], ["b"]],
      [[first, second], ["first", "second"], ["b"]],
      [[first], ["first", null], ["b"]],
    ] as const) {
      reads.length = 0;
      assert.ok(db.submit("", declarations).success);
      assert.deepEqual(read(db, (context) => names(context, "")), expected);
      assert.deepEqual(reads, changed);
    }
  } finally {
    db.close();
  }
});

test("a failed attempt makes no partial answer available in the next request", () => {
  const db = createDatabase();
  let calls = 0;
  const run = query(db, "interrupted", () => {
    if (++calls === 1) throw new Error("interrupted");
    return new Float64Array([-0, 2]);
  });
  const ask = () => read(db, (context) => run(context, "one"));
  try {
    assert.throws(ask, /interrupted/u);
    const returned = ask();
    returned[0] = 1;
    assert.deepEqual(ask(), new Float64Array([-0, 2]));
    assert.equal(calls, 2);
  } finally {
    db.close();
  }
});

function session() {
  const events: string[] = [];
  const db = createDatabase({
    observe: ({ name, type }) => { events.push(name + "." + type); },
  });
  const operations = AutoMovieCompilerStagingCompilation.open({
    records: AutoMovieCompilerRecording.create({ registry: db }),
    rig: () => assert.fail("The walking rig is inline."),
  });
  return {
    events,
    close: () => db.close(),
    motion(staging: IAutoMovieStaging) {
      events.length = 0;
      return read(db, (context) => operations.motion(context, { staging, demand: { report: false } }));
    },
  };
}

test("the last swing changes once and an undo restores both sides of the retained motion", () => {
  const first = stageLimbWalk("flat", "walk");
  const parts = JSON.stringify(first).split('"value":0.14');
  assert.equal(parts.length, 4);
  const second: IAutoMovieStaging = JSON.parse(parts.slice(0, 3).join('"value":0.14') + '"value":0.16' + parts[3]);
  const missing = { ...first, end: atMoment("missing") };
  const live = session();
  const cold = (staging: IAutoMovieStaging) => {
    const other = session();
    try {
      return other.motion(staging);
    } finally {
      other.close();
    }
  };
  try {
    const initial = live.motion(first);
    assert.ok(initial.value);
    assert.ok(live.events.includes("stagingCompilation.pose.execute"));
    const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: initial.value }).value;
    const sample = () => [1.4, 0, 1, 1.4].flatMap((second) =>
      (["left", "right"] as const).map((side) => reader.read({ second, side, rates: true })));
    const kept = sample();
    assert.deepEqual(live.motion(structuredClone(first)), initial);
    assert.deepEqual(live.events, ["stagingCompilation.played.reuse"]);
    const edited = live.motion(second);
    assert.ok(edited.value);
    assert.notEqual(edited.value.digest, initial.value.digest);
    assert.deepEqual(edited, cold(second));
    assert.deepEqual(live.motion(first), initial);
    const refused = live.motion(missing);
    assert.equal(refused.success, false);
    assert.deepEqual(refused, cold(missing));
    assert.deepEqual(live.motion(first), initial);
    live.close();
    assert.deepEqual(sample(), kept);
  } finally {
    live.close();
  }
});
