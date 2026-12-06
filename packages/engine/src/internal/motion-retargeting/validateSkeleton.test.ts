import type { IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateSkeleton } from "./validateSkeleton";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const unit = { x: 1, y: 1, z: 1 };
function bone(name: string, parent: string | null, y: number, x: number = 0) {
  return { bone: name, parent, rest: { translation: { x, y, z: 0 }, rotation: identity, scale: unit }, constraint: null };
}
function skeleton(id: string, bones: ReturnType<typeof bone>[]) {
  return { id, bones } as never as IAutoMovieSkeleton;
}
const leg = (id: string) => skeleton(id, [bone("hips", null, 1), bone("leftUpperLeg", "hips", -0.1, 0.1), bone("leftLowerLeg", "leftUpperLeg", -0.45), bone("leftFoot", "leftLowerLeg", -0.45)]);

describe("validateSkeleton", () => {
  test("accepts a well-formed skeleton holding the required bones", () => {
    const collector = new AutoMovieEngineViolationCollector();
    assert.equal(validateSkeleton("source", leg("s"), ["leftFoot"], collector), true);
  });
  test("reports a repeated bone, a missing parent and a missing required bone, in that order", () => {
    const collector = new AutoMovieEngineViolationCollector();
    const broken = skeleton("b", [bone("hips", null, 1), bone("spine", "chest", 0.2), bone("hips", null, 1)]);
    assert.equal(validateSkeleton("target", broken, ["head"], collector), false);
    assert.deepEqual(collector.items.map((v) => v.path), [
      "$input.target.bones[2].bone",
      "$input.target.bones[1].parent",
      '$input.target.bones["head"]',
    ]);
  });
  test("judges only findings added by this call", () => {
    const collector = new AutoMovieEngineViolationCollector();
    collector.push("type", "$input.other", "earlier", 0);
    assert.equal(validateSkeleton("source", leg("s"), [], collector), true);
  });
});
