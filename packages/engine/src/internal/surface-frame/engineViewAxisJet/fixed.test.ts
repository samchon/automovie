import type { IAutoMovieLoftSectionFrame, IAutoMovieViewAxisJet } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fixed } from "./fixed";

test("differentiates only the origin and copies its derivatives", () => {
  const value: IAutoMovieLoftSectionFrame = { origin: [1, 2, 3], u: [1, 0, 0], v: [0, 0, 1] };
  const first: [number, number, number] = [0, 1, 0];
  const second: [number, number, number] = [0.5, 0, 0];
  const jet: IAutoMovieViewAxisJet.IJet = fixed(value, first, second);
  assert.equal(jet.value, value);
  assert.deepEqual(jet.first, { origin: [0, 1, 0], u: [0, 0, 0], v: [0, 0, 0] });
  assert.deepEqual(jet.second, { origin: [0.5, 0, 0], u: [0, 0, 0], v: [0, 0, 0] });
  first[1] = 9;
  assert.equal(jet.first.origin[1], 1);
});
