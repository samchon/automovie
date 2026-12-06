import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { motionArticulationArchetype } from "./motionArticulationArchetype";

const FRAME = AutoMovieArchetypeFrame.upright({ x: 0, y: 0, z: 0 });

test("holds a fixed affordance still, slides a slider along +X and presses a pedal down -Y", (): void => {
  const fixed: IAutoMovieAffordance = { id: "fixed", kind: "socket", frame: FRAME, extent: null };
  assert.deepEqual(motionArticulationArchetype(fixed, 3), AutoMovieArchetypeFrame.STILL);
  // A slider turned a quarter about +Y slides along its local +X, which is world -Z.
  const turned = { ...FRAME, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } };
  const slider: IAutoMovieAffordance = { id: "slider", kind: "slider", frame: turned, extent: null, travel: 2 };
  const slid = motionArticulationArchetype(slider, 1.5);
  assert.deepEqual(slid.rotation, { x: 0, y: 0, z: 0, w: 1 });
  assert.ok(Math.hypot(slid.translation.x, slid.translation.y, slid.translation.z + 1.5) <= 1e-12);
  const pedal: IAutoMovieAffordance = { id: "pedal", kind: "pedal", frame: FRAME, extent: null, travel: 0.5 };
  const pressed = motionArticulationArchetype(pedal, 0.25).translation;
  assert.ok(Math.hypot(pressed.x, pressed.y + 0.25, pressed.z) <= 1e-12);
});

test("turns a hinge about its frame's +Y through its origin", (): void => {
  const hinge: IAutoMovieAffordance = {
    id: "door",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.upright({ x: 1, y: 0, z: 0 }),
    extent: null,
    travel: 90,
  };
  const motion = motionArticulationArchetype(hinge, 90);
  // The origin, 1 m to the hinge's -X, swings to 1 m along its +Z: (1, 0, 1).
  assert.ok(Math.hypot(motion.translation.x - 1, motion.translation.y, motion.translation.z - 1) <= 1e-12);
});

test("returns a fresh motion each call, so editing one leaves the next unchanged", (): void => {
  const fixed: IAutoMovieAffordance = { id: "fixed", kind: "socket", frame: FRAME, extent: null };
  const slider: IAutoMovieAffordance = { id: "slider", kind: "slider", frame: FRAME, extent: null, travel: 2 };
  const still = motionArticulationArchetype(fixed, 0);
  const slid = motionArticulationArchetype(slider, 1);
  still.translation.x = 5;
  slid.rotation.w = 0;
  assert.equal(motionArticulationArchetype(fixed, 0).translation.x, 0);
  assert.equal(motionArticulationArchetype(slider, 1).rotation.w, 1);
  assert.equal(AutoMovieArchetypeFrame.STILL.translation.x, 0);
});
