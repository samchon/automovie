import assert from "node:assert/strict";
import { test } from "vitest";

import { playStated } from "../internal/test/playStated";
import { createBlockRig } from "../internal/test/trial/createBlockRig";
import { AutoMovieKinematicsLoadReading } from "./AutoMovieKinematicsLoadReading";

test("stance load queries report missing without equilibrium computation", (): void => {
  const { staging, schedule, motion } = playStated({
    end: 1,
    bodies: [{ id: "crate", rig: createBlockRig({ id: "crate", mass: 2, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] }) }],
    statements: [],
  });
  const answer = AutoMovieKinematicsLoadReading.over({
    staging, schedule, motion, relation: 0, interval: { start: 0, end: 1 }, most: 50,
  });
  assert.equal(answer.second, null);
  assert.ok(typeof answer.missing === "string");
});
