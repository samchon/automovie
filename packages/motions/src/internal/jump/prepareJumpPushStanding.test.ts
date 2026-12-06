import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareJumpPushStanding } from "./prepareJumpPushStanding";

const HIP: IAutoMovieVector3 = { x: 0.1, y: 1, z: 0.2 };
const ANKLE: IAutoMovieVector3 = { x: 0.1, y: 0.1, z: 0.3 };

test("lowers the hip along gravity by the leg's asked drop", () => {
  const stand = prepareJumpPushStanding((): number => 0.15);
  assert.deepEqual(stand(HIP, ANKLE), { x: 0.1, y: 0.85, z: 0.2 });
});

test("keeps a hip the leg already reaches from", () => {
  assert.strictEqual(prepareJumpPushStanding((): number => 0)(HIP, ANKLE), HIP);
  assert.strictEqual(prepareJumpPushStanding((): number => -0.2)(HIP, ANKLE), HIP);
});

test("refuses an ankle no lowering reaches", () => {
  assert.equal(prepareJumpPushStanding((): number => -Infinity)(HIP, ANKLE), undefined);
});
