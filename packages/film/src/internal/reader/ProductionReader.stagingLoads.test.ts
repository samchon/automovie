import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerStaging,
  IAutoMovieProductionReader,
  IAutoMovieSequence,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { exactSeconds } from "../edit-clock/exactSeconds";
import { layoutEdit } from "../edit-clock/layoutEdit";
import { postMotion } from "../test/staged/postMotion";
import { prepareTestScene } from "../test/staged/prepareTestScene";
import type { IShotReader } from "./IShotReader";
import { ProductionReader } from "./ProductionReader";

test("preserves partial staging loads and their causes on either side of a cut", (): void => {
  const sequence: IAutoMovieCompilerQueryContext.IData<IAutoMovieSequence> = {
    id: "film", type: "sequence", name: null, rate: { numerator: 24000, denominator: 1001 },
    entries: [{ type: "play", id: "a", shot: { type: "reference", target: "shot", id: "s" },
      trim: { type: "seconds", start: 1, duration: 2 }, playbackRate: 1, transition: null }],
  };
  const source = { start: exactSeconds(0), end: exactSeconds(4), events: [] };
  const edit = layoutEdit(sequence, new Map([["a", source]]));
  assert.ok(edit.success);
  const origin = { x: 0, y: 0, z: 0 };
  const scene = prepareTestScene(postMotion(origin, origin));
  assert.ok(scene.success);
  const warning = {
    domain: "compiler", producer: "staging.loads", kind: "missing", severity: "warning",
    path: "$.mass", value: null, segments: ["mass"], sources: [], iterations: [2],
    expected: "A measured mass.", reason: "The mass is unknown.", fix: "State the mass.",
  } as const;
  const error = { ...warning, kind: "missed", severity: "error", reason: "The support was missed." } as const;
  const stale = { ...error, kind: "stale", reason: "This edit was replaced." } as const;
  const calls: [number, string][] = [];
  const staged = {
    ...scene.value,
    loads(second: number, side: "left" | "right"): ReturnType<IAutoMovieCompilerStaging["loads"]> {
      calls.push([second, side]);
      if (second === 2) return { success: false, errors: [stale], warnings: [warning], value: null };
      if (second === 0) return { success: true, value: [] };
      return side === "left"
        ? { success: true, value: [null], warnings: [warning] }
        : { success: false, value: [{ type: "unknown", missing: "mass" }, null], errors: [error], warnings: [warning] };
    },
  };
  const shot = { staged } as IShotReader;
  const reader: IAutoMovieProductionReader = new ProductionReader(
    { sequence, edit: edit.value, bindings: new Map() }, new Map([["a", shot]]), [],
  );
  const left = reader.stagingLoads("a", 1, "left");
  const right = reader.stagingLoads("a", 1, "right");
  const closed = reader.stagingLoads("a", 2, "right");
  assert.deepEqual(reader.stagingLoads("a", 0, "right"), { success: true, value: [] });
  assert.ok(!reader.stagingLoads("missing", 1, "right").success);
  assert.deepEqual(calls, [[1, "left"], [1, "right"], [2, "right"], [0, "right"]]);
  assert.ok(left.success && !right.success && !closed.success);
  assert.deepEqual(left.value, [null]);
  assert.deepEqual(right.value, [{ type: "unknown", missing: "mass" }, null]);
  assert.equal(closed.value, null);
  for (const result of [left, right, closed]) {
    assert.equal(result.warnings?.length, 1);
    assert.deepEqual(result.warnings[0]?.iterations, [2]);
    assert.equal(result.warnings[0]?.causes?.[0], warning);
    assert.equal(result.warnings[0]?.severity, "warning");
  }
  assert.deepEqual(right.errors.map(({ kind, causes }) => [kind, causes]), [["service", [error]]]);
  assert.deepEqual(closed.errors.map(({ kind, causes }) => [kind, causes]), [["stale", [stale]]]);
});
