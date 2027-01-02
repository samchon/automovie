import assert from "node:assert/strict";
import { test } from "vitest";

import { createContext } from "../motion-measuring/createContext";
import { playStated } from "../test/playStated";
import { createBlockRig } from "../test/trial/createBlockRig";
import { loadLimits } from "./loadLimits";

test("loadLimits returns no force-limit probes because mass-support equilibrium is excluded", (): void => {
  const rig = createBlockRig({ id: "crate", mass: 8, half: { x: 0.2, y: 0.2, z: 0.2 }, sites: [] });
  const { staging, schedule, motion } = playStated({
    end: 1,
    bodies: [{ id: "crate", rig }],
    statements: [],
  });
  const context = createContext({ staging, schedule, motion }, null);
  assert.deepEqual(loadLimits(context, 0, [], true), []);
});
