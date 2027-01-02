import assert from "node:assert/strict";
import { test } from "vitest";

import { playStated } from "../test/playStated";
import { createBlockRig } from "../test/trial/createBlockRig";
import { prepareContactReader } from "./prepareContactReader";

test("phase contact-bearing reader returns uncalculated without equilibrium work", (): void => {
  const { staging, schedule } = playStated({
    end: 1,
    bodies: [{ id: "crate", rig: createBlockRig({ id: "crate", mass: 2, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] }) }],
    statements: [],
  });
  const read = prepareContactReader({ staging, schedule, pieces: [], bodies: Int32Array.of(0), phase: 0 });
  const answer = read(0.5, "right");
  assert.equal(answer.success, false);
  assert.deepEqual(answer.value, []);
  if (!answer.success) assert.equal(answer.errors[0]?.kind, "uncalculated");
});
