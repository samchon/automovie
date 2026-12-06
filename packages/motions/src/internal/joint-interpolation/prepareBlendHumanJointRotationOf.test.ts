import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanJointBlendFrame } from "./IHumanJointBlendFrame";
import { prepareBlendHumanJointReadRotation } from "./prepareBlendHumanJointReadRotation";
import { prepareBlendHumanJointRotationOf } from "./prepareBlendHumanJointRotationOf";
import { prepareHumanJointBlendFrame } from "./prepareHumanJointBlendFrame";

/** Angle round-trip rounding, degrees. */
const ROUNDING: number = 1e-9;

async function shoulder(): Promise<IHumanJointBlendFrame> {
  const frame: IHumanJointBlendFrame | null = prepareHumanJointBlendFrame(
    await humanFixtureBody("m-average"),
    "rightUpperArm",
  );
  assert.notEqual(frame, null);
  return frame!;
}

test("composes a unit rotation from a joint's angles", async () => {
  const q = prepareBlendHumanJointRotationOf(await shoulder())([40, 30, -20]);
  assert.ok(Math.abs(Math.hypot(q.x, q.y, q.z, q.w) - 1) <= 1e-15);
});

test("reads back the angles a rotation was composed from", async () => {
  const frame: IHumanJointBlendFrame = await shoulder();
  const of = prepareBlendHumanJointRotationOf(frame);
  const read = prepareBlendHumanJointReadRotation(frame);
  for (const angles of [
    [0, 0, 0],
    [40, 30, -20],
    [-15, 60, 45],
  ] as const) {
    const back: readonly [number, number, number] = read(of(angles));
    for (let axis: number = 0; axis < 3; ++axis)
      assert.ok(
        Math.abs(back[axis]! - angles[axis]!) <= ROUNDING,
        `axis ${axis} of ${angles.join(", ")} read ${back[axis]}`,
      );
  }
});
