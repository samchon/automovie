import type { IAutoMovieSeededChainFit } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IStage } from "./IStage";
import { advance } from "./advance";

const at = { pose: [], seeds: { leftLeg: 1 }, values: { leftLeg: 0.1 }, placed: [] } as unknown as IStage;
const fitted = (seed: number) => ({ pose: [seed], seed, value: seed / 10 }) as unknown as IAutoMovieSeededChainFit;

test("takes the fitted pose and records the limb's seed and value beside the earlier ones", () => {
  const next = advance(at, "rightLeg", fitted(2));
  assert.deepEqual(next.pose, [2]);
  assert.deepEqual(next.seeds, { leftLeg: 1, rightLeg: 2 });
  assert.deepEqual(next.values, { leftLeg: 0.1, rightLeg: 0.2 });
  assert.deepEqual(next.placed, []);
});

test("marks an arm's side as placed, in order", () => {
  const left = advance(at, "leftArm", fitted(3));
  assert.deepEqual(advance(left, "rightArm", fitted(4)).placed, ["left", "right"]);
  assert.deepEqual(at.placed, []);
});
