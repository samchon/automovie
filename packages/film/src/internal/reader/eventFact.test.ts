import type { IAutoMovieFilmView } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { eventFact } from "./eventFact";
import { eventFrames } from "./eventFrames";

const rotation = { x: 0, y: 0, z: 0, w: 1 };
const view = {
  environment: null,
  performance: { performers: [{
    id: "ann", placement: null, root: { position: { x: 3, y: 0, z: 4 }, rotation },
    frames: ["leftUpperArm", "leftLowerArm"].map((name) => ({ type: "joint", performer: "ann", path: [name] })),
    motion: { expression: null, pose: { joints: [{ bone: "leftLowerArm", flexion: 40, abduction: null, twist: null }] } },
  }] },
} as unknown as Pick<IAutoMovieFilmView, "performance" | "environment">;

test("gives the measured number of a fact that fails", (): void => {
  const origin = { kind: "point", position: { x: 0, y: 0, z: 0 } } as const;
  const result = eventFact(view, { kind: "distance", from: origin, to: { kind: "node", id: "ann" }, operator: "<=", value: 1, tolerance: 0 });
  assert.equal(result.holds, false);
  assert.equal(result.value, 5);
  assert.match(result.reason, /5 metres/u);
});

test("measures between features of any two objects", (): void => {
  const half: number = Math.SQRT1_2;
  const stage = { environment: null, performance: { performers: [
    { id: "mare", frames: [{ type: "joint", performer: "mare", path: ["muzzle"],
      world: { translation: { x: 1, y: 1, z: 0 }, rotation, scale: { x: 1, y: 1, z: 1 } } }] },
    { id: "crane", frames: [{ type: "part", performer: "crane", path: ["boom", "hook"],
      // Turned a quarter about the vertical, so its own +Z points along world +X.
      world: { translation: { x: 2, y: 1, z: 0 }, rotation: { x: 0, y: half, z: 0, w: half }, scale: { x: 1, y: 1, z: 1 } } }] },
  ] } } as unknown as typeof view;
  const from = { kind: "feature", frame: { type: "joint", performer: "mare", path: ["muzzle"] } } as const;
  const hook = { type: "part", performer: "crane", path: ["boom", "hook"] } as const;
  const law = { kind: "distance", from, operator: "==", tolerance: 1e-12 } as const;
  assert.equal(eventFact(stage, { ...law, to: { kind: "feature", frame: hook }, value: 1 }).holds, true);
  assert.equal(eventFact(stage, { ...law, to: { kind: "feature", frame: hook, offset: { x: 0, y: 0, z: 2 } }, value: 3 }).holds, true);
  const absent = eventFact(stage, { ...law, to: { kind: "feature", frame: { ...hook, path: ["boom", "jib"] } }, value: 0 });
  assert.equal(absent.value, null);
  assert.match(absent.reason, /"crane" has no part "boom\/jib"/u);
  const facts = [{ ...law, to: { kind: "feature", frame: hook }, value: 1 }] as const;
  assert.deepEqual(eventFrames([{ predicates: facts }] as unknown as Parameters<typeof eventFrames>[0]), [from.frame, hook]);
});

test("never lets a missing measurement pass for zero", (): void => {
  const flexion = { kind: "joint-angle", actor: "ann", axis: "flexion", operator: "==", value: 0, tolerance: 0 } as const;
  const absent = eventFact(view, { ...flexion, bone: "rightLowerArm" });
  assert.equal(absent.holds, false);
  assert.equal(absent.value, null);
  assert.match(absent.reason, /"rightLowerArm"/u);
  assert.match(eventFact(view, { ...flexion, actor: "bob", bone: "leftLowerArm" }).reason, /"bob"/u);
  assert.equal(eventFact(view, { ...flexion, bone: "leftLowerArm", value: 40 }).holds, true);
});

test("reads an omitted axis at the rest angle of the joint", (): void => {
  // The upper arm of a human rests at 90 degrees of abduction.
  const arm = eventFact(view, { kind: "joint-angle", actor: "ann", bone: "leftUpperArm", axis: "abduction", operator: "==", value: 90, tolerance: 0 });
  assert.equal(arm.value, 90);
  assert.equal(arm.holds, true);
});
