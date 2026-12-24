import type { IAutoMovieHumanError } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readHumanJointRanges } from "./readHumanJointRanges";

/** The places that a reading complains about, and what it gives back. */
function read(rows: unknown): { readonly value: unknown; readonly paths: readonly string[] } {
  const errors: IAutoMovieHumanError[] = [];
  const value: unknown = readHumanJointRanges(rows, "ranges", errors);
  return { value, paths: errors.map((error) => error.path) };
}

describe("the stated ranges of a person's joints", (): void => {
  test("are copied where each row is one that a joint can take", (): void => {
    const rows = [
      { joint: "leftLowerLeg", flexion: { min: 0, max: 90 } },
      { joint: "rightUpperArm", abduction: { min: -10, max: 100 }, twist: { min: -40, max: 60 } },
    ];
    const { value, paths } = read(rows);
    assert.deepEqual(paths, []);
    assert.deepEqual(value, rows);
    assert.notEqual(value, rows);
  });

  test("are told with their place where a joint, an axis or an end is none", (): void => {
    const flexion = { min: 0, max: 90 };
    assert.deepEqual(read([{ joint: "tail", flexion }]).paths, ["ranges[0].joint"]);
    assert.deepEqual(read([{ joint: "jaw", flexion }]).paths, ["ranges[0].joint"]);
    assert.deepEqual(
      read([{ joint: "leftLowerLeg", flexion }, { joint: "leftLowerLeg", flexion }]).paths,
      ["ranges[1].joint"],
    );
    assert.deepEqual(read([{ joint: "leftLowerArm", abduction: { min: 0, max: 5 } }]).paths, ["ranges[0].abduction"]);
    assert.deepEqual(read([{ joint: "leftLowerLeg", flexion: { min: 10, max: 90 } }]).paths, ["ranges[0].flexion.min"]);
    assert.deepEqual(read([{ joint: "leftLowerLeg", flexion: { min: 0, max: 200 } }]).paths, ["ranges[0].flexion.max"]);
  });
});
