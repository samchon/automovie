import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_FACE_BASE_NAMES } from "../face-channels/HUMAN_FACE_BASE_NAMES";
import { HUMAN_FACE_MOTIONS } from "./HUMAN_FACE_MOTIONS";

describe("HUMAN_FACE_MOTIONS", (): void => {
  const carried: Set<string> = new Set(
    Object.entries(HUMAN_FACE_MOTIONS).flatMap(([name, { sides }]): string[] =>
      sides === "together" ? [name] : [`${name}Left`, `${name}Right`]),
  );

  test("carries every direct channel, and none that a joint or a law of its own moves", (): void => {
    const others: RegExp = /^(jaw|eyeLook)|^(mouthClose|tongueOut)$/;
    for (const name of HUMAN_FACE_BASE_NAMES)
      assert.equal(carried.has(name), !others.test(name), name);
  });

  test("names no channel that the face does not have", (): void => {
    const known: ReadonlySet<string> = new Set(HUMAN_FACE_BASE_NAMES);
    assert.deepEqual([...carried].filter((name: string): boolean => !known.has(name)), []);
  });

  test("moves the middle of a face straight ahead or up when both sides move together", (): void => {
    for (const [name, { sides, shifts }] of Object.entries(HUMAN_FACE_MOTIONS))
      if (sides === "together")
        for (const place of ["glabella", "forehead", "noseBase", "upperEdge", "upperBorder", "lowerEdge", "lowerBorder", "sublabial", "chin"] as const)
          assert.equal(shifts[place]?.[2] ?? 0, 0, `${name} ${place}`);
  });
});
