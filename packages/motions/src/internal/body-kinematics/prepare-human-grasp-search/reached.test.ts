import type { IAutoMovieMotionHumanGrasp } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { GraspUseReader } from "./GraspUseReader";
import { reached } from "./reached";

const reach = { cost: 1 } as unknown as IAutoMovieMotionHumanGrasp.IReach;
const use: GraspUseReader = () => ({}) as IAutoMovieMotionHumanGrasp.IKey;

test("attaches the use reader to a reached key without changing the reach", () => {
  const out = reached({ reach, use, least: 0, held: true, nearest: 0 });
  assert.equal(out.use, use);
  assert.notEqual(out, reach);
  assert.equal((reach as { use?: unknown }).use, undefined);
});

test("keeps the reach alone when the search found no use reader or no reach", () => {
  assert.equal(reached({ reach, use: undefined, least: 0, held: false, nearest: 0 }), reach);
  assert.equal(reached({ reach: undefined, use, least: 0, held: false, nearest: 0 }), undefined);
});
