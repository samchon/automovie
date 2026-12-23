import type { IAutoMovieFilmView } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { eventFact } from "./eventFact";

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
