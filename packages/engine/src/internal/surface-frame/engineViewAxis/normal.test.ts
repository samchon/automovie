import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { normal } from "./normal";

void test("returns v cross u, the right-handed section normal", (): void => {
  const frame = { origin: [0, 0, 0], u: [1, 0, 0], v: [0, 1, 0] } as IAutoMovieLoftSectionFrame;
  assert.deepEqual(normal(frame), [0, 0, -1]);
});
