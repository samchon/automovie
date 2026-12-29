import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { drawWheel } from "../internal/test/drawWheel";
import { playStated } from "../internal/test/playStated";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsStagedNaming } from "./AutoMovieKinematicsStagedNaming";

test("body names remain own properties even when they name prototype members", () => {
  const { motion } = playStated({
    end: 1, statements: [], bodies: [{ id: "cart", rig: drawWheel({ kind: "sphere", radius: 0.25 }) }],
  });
  const sample = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion })).read({ second: 0 });
  for (const id of ["cart", "__proto__", "constructor"]) {
    const names = AutoMovieKinematicsStagedNaming.bodies({
      motion: { ...motion, bodies: [{ ...motion.bodies[0]!, id }] }, sample,
    });
    assert.deepEqual(Object.keys(names), [id]);
    assert.equal(Object.getPrototypeOf(names), Object.prototype);
    assert.deepEqual(Object.keys(names[id]!.links), ["axle", "wheel"]);
    assert.equal(names[id]!.coordinates[0]!.value, 0);
  }
});
