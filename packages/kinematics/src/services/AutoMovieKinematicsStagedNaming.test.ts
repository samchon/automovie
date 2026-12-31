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

test("absent bodies skip rig reads and joint-only loose parts skip loose point buffers across edit and restore", () => {
  const { motion } = playStated({
    end: 1, statements: [], bodies: [{ id: "cart", rig: drawWheel({ kind: "sphere", radius: 0.25 }) }],
  });
  const sample = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion })).read({ second: 0 });
  const originalBody = motion.bodies[0]!;
  let absentRigReads = 0;
  const watchedAbsent = {
    ...originalBody,
    id: "ghost",
    rig: {
      ...originalBody.rig,
      get links() { ++absentRigReads; return originalBody.rig.links; },
      get coordinates() { ++absentRigReads; return originalBody.rig.coordinates; },
    },
  };
  const presentState = sample.bodies[0]!;
  assert.ok(presentState.type === "present");
  let jointLooseReads = 0;
  const looseBuffers: Float32Array[] = [new Float32Array(3)];
  Object.defineProperty(looseBuffers, 0, {
    get() { ++jointLooseReads; return new Float32Array(3); },
  });
  const jointRig = {
    ...originalBody.rig,
    rig: {
      ...originalBody.rig.rig,
      loose: [{ type: "joints" as const, id: "chain", joints: ["axle"] }],
    },
  };
  const jointBody = { ...originalBody, id: "cart", rig: jointRig };
  const initial = AutoMovieKinematicsStagedNaming.bodies({
    motion: { ...motion, bodies: [watchedAbsent, jointBody] },
    sample: { ...sample, bodies: [{ type: "absent" }, { ...presentState, loose: looseBuffers }] },
  });
  assert.equal(initial.ghost, null);
  assert.equal(absentRigReads, 0);
  assert.deepEqual(initial.cart?.loose, {});
  assert.equal(jointLooseReads, 0);

  // Edit and restore parity.
  const edited = AutoMovieKinematicsStagedNaming.bodies({
    motion: { ...motion, bodies: [originalBody] },
    sample,
  });
  assert.ok(edited.cart !== null);
  const restored = AutoMovieKinematicsStagedNaming.bodies({
    motion: { ...motion, bodies: [watchedAbsent, jointBody] },
    sample: { ...sample, bodies: [{ type: "absent" }, { ...presentState, loose: looseBuffers }] },
  });
  assert.deepEqual(restored, initial);
  assert.equal(absentRigReads, 0);
  assert.equal(jointLooseReads, 0);
});
