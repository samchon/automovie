import type { IAutoMovieMotionHumanBody } from "@automovie/interface";
import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HumanFitPairs } from "./HumanFitPairs";

describe("HumanFitPairs", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const pairs = HumanFitPairs(body);
  const m = body.measure;

  test("pairs each arm's upper arm and forearm with each thigh, the forearm with each shank, and the chest with each thigh", () => {
    // Two arms by two legs by three pairs, and the chest against two thighs.
    assert.equal(pairs.length, 2 * 2 * 3 + 2);
    const names = pairs.map(({ a, b }) => `${a.bone}-${b.bone}`);
    assert.equal(new Set(names).size, pairs.length);
    for (const side of ["left", "right"])
      for (const other of ["left", "right"]) {
        assert.ok(names.includes(`${side}UpperArm-${other}UpperLeg`));
        assert.ok(names.includes(`${side}LowerArm-${other}UpperLeg`));
        assert.ok(names.includes(`${side}LowerArm-${other}LowerLeg`));
      }
    assert.ok(names.includes("chest-leftUpperLeg") && names.includes("chest-rightUpperLeg"));
  });

  test("runs each capsule from its joint to the next and sizes it by the body's measure", () => {
    const radii: Record<string, [string, number]> = {
      UpperArm: ["LowerArm", m.upperArmRadius],
      LowerArm: ["Hand", m.forearmRadius],
      UpperLeg: ["LowerLeg", m.thighRadius],
      LowerLeg: ["Foot", m.shankRadius],
    };
    for (const { a, b } of pairs)
      for (const capsule of [a, b]) {
        if (capsule.bone === "chest") {
          assert.deepEqual(capsule, { bone: "chest", end: "neck", radius: m.chestDepth / 2 });
          continue;
        }
        const side: string = capsule.bone.startsWith("left") ? "left" : "right";
        const [end, radius] = radii[capsule.bone.slice(side.length)]!;
        assert.deepEqual(capsule, { bone: capsule.bone, end: `${side}${end}`, radius });
      }
  });
});
