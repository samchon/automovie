import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { humanFootBones } from "./humanFootBones";

describe("humanFootBones", async () => {
  const body = await humanFixtureBody("m-average");

  test("names each bone that carries a foot socket or outline frame once", () => {
    const both = humanFootBones(body);
    assert.equal(new Set(both).size, both.length);
    assert.ok(both.includes("leftFoot") && both.includes("rightFoot"));
  });

  test("lists one side's bones first and only that side's when asked", () => {
    const left = humanFootBones(body, ["left"]);
    const right = humanFootBones(body, ["right"]);
    assert.deepEqual(humanFootBones(body), [...left, ...right]);
    assert.ok(left.every((bone: string): boolean => !bone.startsWith("right")));
  });
});
