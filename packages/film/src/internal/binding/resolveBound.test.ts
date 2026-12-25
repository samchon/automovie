import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFilmFinding } from "../diagnostics/IFilmFinding";
import { refuse } from "../diagnostics/refuse";
import { displayTime } from "../edit-clock/displayTime";
import type { IFilmResult } from "./IFilmResult";
import { resolveBound } from "./resolveBound";

test("reads a moment through the staging and hands on why it has none", (): void => {
  const moment = { type: "moment", path: ["round", "turn"], passes: [-1], side: "at", offset: 0.25 } as const;
  const errors: IFilmFinding[] = [];
  let second: number | null = 1;
  function declared(bound: Parameters<Parameters<typeof resolveBound>[1]>[0]): IFilmResult<number> {
    assert.deepEqual(bound, moment);
    return second !== null ? { success: true, value: second } :
      refuse("film.bind", "edit", ["path"], "turn", "A statement", "Missing statement.", "Name a statement.");
  }
  function read(): ReturnType<typeof resolveBound> {
    return resolveBound(moment, declared, (found): void => { errors.push(...found); });
  }
  assert.equal(displayTime(read()!), 1);
  second = 2;
  assert.equal(displayTime(read()!), 2);
  second = null;
  assert.equal(read(), null);
  assert.deepEqual(errors.map(({ segments, reason }) => [segments, reason]), [[["path"], "Missing statement."]]);
});

test("a second and a frame are read from the clock alone", (): void => {
  function never(): never {
    throw new Error("The movement of the scene was asked.");
  }
  assert.equal(displayTime(resolveBound({ type: "second", seconds: 1.5 }, never, never)!), 1.5);
  // Frame 48 of 24 frames in a second begins at 48 / 24 = 2 s.
  assert.equal(displayTime(resolveBound(
    { type: "frame", frame: 48, rate: { numerator: 24, denominator: 1 } }, never, never)!), 2);
  assert.equal(resolveBound({ type: "second", seconds: -1 }, never, never), null);
});
