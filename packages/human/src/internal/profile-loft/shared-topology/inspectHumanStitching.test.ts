import assert from "node:assert/strict";

import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import { test } from "vitest";

import { inspectHumanStitching } from "./inspectHumanStitching";

test("an anatomical rail needs exactly two opposite incident faces", () => {
  const read = (faces: readonly number[]): string[] => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    inspectHumanStitching(4, Uint32Array.from(faces), notes, new Map([[1, "wrist"]]));
    return notes.map(({ detail }) => detail);
  };
  const rest = [0, 1, 3, 1, 2, 3, 2, 0, 3];
  const cap = [0, 2, 1];
  assert.deepEqual(read([...rest, ...cap]), []);
  assert.ok(read(rest).some((detail) => detail.includes("wrist (0, 1) open")));
  assert.ok(read([...rest, 0, 1, 2]).some((detail) => detail.includes("wrist (0, 1) equally directed")));
  assert.ok(read([...rest, ...cap, ...cap]).some((detail) => detail.includes("wrist (0, 1) overused")));
});
