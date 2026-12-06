import type { IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { prepareEffectors } from "./prepareEffectors";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const unit = { x: 1, y: 1, z: 1 };
function bone(name: string, parent: string | null, y: number, x: number = 0) {
  return { bone: name, parent, rest: { translation: { x, y, z: 0 }, rotation: identity, scale: unit }, constraint: null };
}
function skeleton(id: string, bones: ReturnType<typeof bone>[]) {
  return { id, bones } as never as IAutoMovieSkeleton;
}
const leg = (id: string) => skeleton(id, [bone("hips", null, 1), bone("leftUpperLeg", "hips", -0.1, 0.1), bone("leftLowerLeg", "leftUpperLeg", -0.45), bone("leftFoot", "leftLowerLeg", -0.45)]);

describe("prepareEffectors", () => {
  test("keeps only the requested bones' world positions, by bone index", () => {
    const s = leg("s");
    const read = prepareEffectors(s, indexSkeletonTopology(s), {}, {}, ["leftFoot"]);
    const points = read({ skeleton: "s", root: null, joints: [] });
    const present = points.flatMap((p, i) => (p === undefined ? [] : [i]));
    assert.equal(present.length, 1);
    const foot = points[present[0]!]!.worldPosition;
    assert.ok(Math.abs(foot.x - 0.1) < 1e-12 && Math.abs(foot.y - 0) < 1e-12);
  });
});
