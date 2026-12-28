import type { IAutoMovieStagingStatement } from "@automovie/interface";
import { AutoMovieMotionFrame } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import * as mugBeat from "../../../scaffold/production/src/examples/mugBeat";
import { compileShippedExample } from "../test/scaffold/compileShippedExample";

describe("the examples of a new production", (): void => {
  test("mugBeat starts and returns to the same bench frame through both handovers", () => {
    const { beside, facing, on, turned } = AutoMovieMotionFrame;
    const { staging } = mugBeat.mugBeat();
    const mug = staging.bodies.find(({ id }) => id === "mug")!.start!;
    const top = beside(on("bench", "top"), { x: -0.24, z: 0.06 - 0.635 / 2 }, turned("y", 180));
    assert.deepEqual(mug.in, top);
    assert.deepEqual(mug.place, {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    function join(act: string, transfer: string, end: string) {
      let statements: readonly IAutoMovieStagingStatement[] = staging.statements;
      for (const name of [act, "way", transfer, "way"]) {
        const group = statements.find(({ id }) => id === name);
        assert.ok(group?.type === "group", name);
        statements = group.statements;
      }
      const relation = statements.find(({ id }) => id === end);
      assert.ok(relation?.type === "relation", end);
      return relation;
    }
    const picks = join("picks", "takes", "given");
    const puts = join("puts", "places", "taken");
    assert.equal(picks.a, mug.in);
    assert.equal(puts.a, mug.in);
    assert.deepEqual(picks.b, facing(facing(on("mug"))));
    assert.deepEqual(puts.b, picks.b);
    const palm = join("picks", "takes", "taken");
    assert.deepEqual(palm.a, beside(on("ana", "rightPalm"), { y: 0.02, z: 0.05 }));
    assert.deepEqual(palm.b, facing(on("mug", "grip")));

    const bench = { x: 0.02, y: 0, z: 0.48, facing: 0 };
    for (const change of [
      { at: bench },
      { at: { ...bench, facing: 15 } },
      { at: bench, height: 0.87 },
      { at: bench, depth: 0.8 },
    ]) {
      const moved = mugBeat.mugBeat(change).staging;
      const origin = moved.bodies.find(({ id }) => id === "bench")!.start!;
      const { x, y, z, facing: heading } = change.at;
      assert.deepEqual(origin.in, beside({ type: "world" }, { x, y, z }, turned("y", heading)));
      const start = moved.bodies.find(({ id }) => id === "mug")!.start!;
      assert.ok(start.in.type === "offset");
      assert.deepEqual(start.in.from, on("bench", "top"));
      assert.deepEqual(start.in.by, top.by);
      assert.equal(start.in.shift?.x, -0.24);
      const front = -(change.depth ?? 0.635) / 2;
      assert.equal(start.in.shift?.z, front + 0.06);
      assert.deepEqual(start.place, mug.place);
      // All moments, holds, offsets and hand poses survive the change of support.
      assert.deepEqual(moved.end, staging.end);
      const expected = JSON.stringify(staging.statements,
        (_key, value: unknown) => value === mug.in ? start.in : value);
      assert.deepEqual(moved.statements, JSON.parse(expected));
    }
  });

  test("mugBeat admits its declarations, schedule, and opening-pose staging", (): void => {
    compileShippedExample("mugBeat", mugBeat);
  });
});
