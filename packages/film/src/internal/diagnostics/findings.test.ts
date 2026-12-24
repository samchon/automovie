import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFilmResult } from "../binding/IFilmResult";
import type { IFindings } from "./IFindings";
import { conclude } from "./conclude";
import { filmFinding } from "./filmFinding";
import { gather } from "./gather";
import { publish } from "./publish";

const lens = filmFinding("film.prepare", "optics", ["lens"], 0, "A lens", "It has no length.", "Give it a length.");
const advice = { ...filmFinding("film.prepare", "optics", ["focus"], 0, "A focus", "It is near.", "Look."), severity: "warning" as const };

test("a value goes on with the findings of each step, placed where the sequence plays the shot", (): void => {
  const found: IFindings = { errors: [], warnings: [] };
  const step: IFilmResult<number, number | null> = { success: false, value: 5, errors: [lens], warnings: [advice] };
  assert.equal(gather(found, step, 2), 5);
  assert.equal(gather(found, step, ["layers", 1, "clips", 0]), 5);
  assert.equal(gather(found, step), 5);
  assert.deepEqual(found.errors.map(({ segments, path }) => [segments, path]), [
    [["entries", 2, "shot", "lens"], "$input.entries[2].shot.lens"],
    [["layers", 1, "clips", 0, "shot", "lens"], "$input.layers[1].clips[0].shot.lens"],
    [["lens"], "$input.lens"],
  ]);
  assert.equal(found.warnings.length, 3);
});

test("a value with a fault is a success outside film and tells the fault before the advice", (): void => {
  const faulty: IFilmResult<number, number | null> = conclude<number | null>(5, { errors: [lens], warnings: [advice] });
  assert.equal(faulty.success, false);
  assert.deepEqual(publish(faulty), { success: true, value: 5, warnings: [lens, advice] });
  const nothing: IFilmResult<number, number | null> = conclude<number | null>(null, { errors: [lens], warnings: [] });
  assert.deepEqual(publish(nothing), { success: false, value: null, errors: [lens] });
  assert.deepEqual(conclude(5, { errors: [], warnings: [] }), { success: true, value: 5 });
});