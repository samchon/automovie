import type { IAutoMovieSkeleton } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBoneMap } from "./prepareBoneMap";

const identity = { x: 0, y: 0, z: 0, w: 1 };
const unit = { x: 1, y: 1, z: 1 };
function bone(name: string, parent: string | null, y: number, x: number = 0) {
  return { bone: name, parent, rest: { translation: { x, y, z: 0 }, rotation: identity, scale: unit }, constraint: null };
}
function skeleton(id: string, bones: ReturnType<typeof bone>[]) {
  return { id, bones } as never as IAutoMovieSkeleton;
}
const leg = (id: string) => skeleton(id, [bone("hips", null, 1), bone("leftUpperLeg", "hips", -0.1, 0.1), bone("leftLowerLeg", "leftUpperLeg", -0.45), bone("leftFoot", "leftLowerLeg", -0.45)]);

describe("prepareBoneMap", () => {
  test("lists resolved bones by humanoid index with gaps for absent bones", () => {
    const read = prepareBoneMap(leg("s"));
    const bones = read({ skeleton: "s", root: null, joints: [] });
    const named = bones.filter((b) => b !== undefined).map((b) => b!.bone).sort();
    assert.deepEqual(named, ["hips", "leftFoot", "leftLowerLeg", "leftUpperLeg"]);
    const lower = bones.find((b) => b?.bone === "leftLowerLeg")!;
    assert.ok(Math.abs(lower.worldPosition.y - 0.45) < 1e-12);
  });
  test("limits outputs to the requested bones and their ancestry", () => {
    const bones = prepareBoneMap(leg("s"), undefined, undefined, undefined, ["leftUpperLeg"])({ skeleton: "s", root: null, joints: [] });
    assert.ok(!bones.some((b) => b?.bone === "leftFoot"));
  });
});
