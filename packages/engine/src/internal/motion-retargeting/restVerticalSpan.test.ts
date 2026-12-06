import type { IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { restVerticalSpan } from "./restVerticalSpan";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const unit = { x: 1, y: 1, z: 1 };
function bone(name: string, parent: string | null, y: number, x: number = 0) {
  return { bone: name, parent, rest: { translation: { x, y, z: 0 }, rotation: identity, scale: unit }, constraint: null };
}
function skeleton(id: string, bones: ReturnType<typeof bone>[]) {
  return { id, bones } as never as IAutoMovieSkeleton;
}
const leg = (id: string) => skeleton(id, [bone("hips", null, 1), bone("leftUpperLeg", "hips", -0.1, 0.1), bone("leftLowerLeg", "leftUpperLeg", -0.45), bone("leftFoot", "leftLowerLeg", -0.45)]);

describe("restVerticalSpan", () => {
  test("reads the floor at the lowest rest bone and the height above it", () => {
    const span = restVerticalSpan(leg("s"));
    assert.ok(Math.abs(span.floor - 0) < 1e-12);
    assert.ok(Math.abs(span.height - 1) < 1e-12);
  });
  test("keeps a rig authored above the origin standing on its lowest bone", () => {
    const raised = skeleton("r", [bone("hips", null, 3), bone("spine", "hips", 0.5)]);
    const span = restVerticalSpan(raised);
    assert.equal(span.floor, 3);
    assert.equal(span.height, 0.5);
  });
  test("reads zero for an empty skeleton", () => {
    assert.deepEqual(restVerticalSpan(skeleton("e", [])), { floor: 0, height: 0 });
  });
});
