import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../statement/onPart";
import { STAGE_START } from "../test/staging/STAGE_START";
import type { IExerciseCourse } from "./IExerciseCourse";
import { STANDS } from "./STANDS";
import { exerciseBody } from "./exerciseBody";
import { exerciseSet } from "./exerciseSet";

describe("Exercise set declarations", () => {
  const repeat = (rests: readonly IExerciseCourse.IRest[], lifts: readonly IExerciseCourse.ILift[], count: number) => {
    const props = {
      who: { body: "a", stood: STAGE_START }, bodies: ["a"] as const, rests, seconds: undefined,
      set: { count, turns: [{ positions: ["lift", "down", "rest"].map((name) => ({ ...STANDS, name, arrives: 0.5 })), lifts }] },
      arms: Array.from({ length: 3 }, () => ({ ends: [], bends: [] })),
    };
    return exerciseSet(props).beside;
  };

  const rest = (part: string): IExerciseCourse.IRest => ({
    part, since: "fours", sets: null,
    on: (span, lay) => {
      const kept = { type: "kept", at: lay ?? { type: "instant", id: "fours" } } as const;
      return { ...span, a: onPart("ground"), b: onPart("a", part), hold: { x: kept, z: kept } };
    },
  });

  test.each([4, 8])("Group exercise lifts and prepare requested standing inputs once per act, %i parts", (size) => {
    const rests = Array.from({ length: size }, (_, i) => rest(`part${i}`));
    let reads = 0;
    const lifts = Array.from({ length: 2 * size }, (_, i) => ({
      get part() { ++reads; return `part${i % (size - 1)}`; },
      leaves: "lift", comes: "down",
    }));
    assert.deepEqual(repeat([], lifts, 2), []);
    const unused = reads;
    const beside = repeat(rests, lifts, 2);
    assert.equal(beside.at(-1)?.except, undefined);
    // One exclusion for each lift of a pass, not for each lift of each pass.
    assert.equal(beside.reduce((n, row) => n + (row.except?.length ?? 0), 0), 2 * size);
    assert.ok(beside.every((row) => (row.except ?? []).every(({ every }) => every === "@Exercise/reps/way/pass")));
    let shoulders = 0;
    const performers = Array.from({ length: size }, (_, i) => exerciseBody({
      body: { id: `athlete${i}`, names: { get leftUpperArm() { ++shoulders; return `shoulder${i}`; } } },
      stood: STAGE_START, ground: onPart("ground"), side: "right", count: 2,
      alternates: false, expanded: false, order: undefined, on: { site: onPart("ground") },
    }));
    for (const person of performers) assert.equal(person.feet().length, 4);
    const standing = shoulders;
    for (const person of performers) {
      assert.equal(person.shoulders, person.shoulders);
      assert.equal(person.floor, person.floor);
      assert.equal(person.into, person.into);
    }
    assert.deepEqual([unused, reads, standing, shoulders], [0, 2 * size, 0, size]);
    assert.deepEqual(repeat(rests, lifts, 64), beside);
  });

  test.each([2, 64])("a lift from the begin of a turn comes every one of %i passes", (count) => {
    const [only] = repeat([rest("knee")], [{ part: "knee", leaves: "begin", comes: "down" }], count);
    assert.deepEqual(only?.except, [{
      type: "interval",
      every: "@Exercise/reps/way/pass",
      // A pass begins where the last position of the pass before it is reached.
      from: { type: "instant", id: "@Exercise/reps/way/rest1x", later: -1 },
      to: { type: "instant", id: "@Exercise/reps/way/down1x" },
    }]);
  });

  test.each([8, 16])("a resting knee keeps the declared return through %i passes", (count) => {
    for (const part of ["leftKnee", "rightKnee"]) {
      for (const leaves of ["begin", "lift", null]) {
        for (const lay of [undefined, "down", "rest", "down"]) {
          const contact = { ...rest(part), ...(lay === undefined ? {} : { lay }) };
          const [first] = repeat([contact], leaves === null ? [] : [{ part, leaves, comes: "down" }], count);
          const mark = { type: "kept", at: { type: "instant", id: lay === undefined ? "fours" : `@Exercise/reps/way/${lay}1x0` } };
          assert.deepEqual(first?.hold, { x: mark, z: mark });
          assert.equal(first?.except?.length ?? 0, leaves === null ? 0 : 1);
        }
      }
    }
  });
});
