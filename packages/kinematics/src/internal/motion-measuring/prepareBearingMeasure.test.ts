import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsLoadReading } from "../../services/AutoMovieKinematicsLoadReading";
import { playStated } from "../test/playStated";
import { createBlockRig } from "../test/trial/createBlockRig";

test("contact bearing and force-load equilibrium measurement are excluded from Kinematics", (): void => {
  const { staging, schedule, motion } = playStated({
    end: 1,
    bodies: [{ id: "crate", rig: createBlockRig({ id: "crate", mass: 2, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] }) }],
    statements: [],
  });
  const reader = AutoMovieKinematicsLoadReading.prepare({ staging, schedule, motion });
  assert.deepEqual(reader.read(0.5, "right"), []);
  const over = reader.over({ relation: 0, interval: { start: 0, end: 1 }, most: 10 });
  assert.equal(over.second, null);
  assert.ok(typeof over.missing === "string");
});
