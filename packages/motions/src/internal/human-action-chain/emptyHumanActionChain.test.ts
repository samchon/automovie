import type { IAutoMovieCompositionSequence } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { emptyHumanActionChain } from "./emptyHumanActionChain";

test("starts an empty sequence with its own parts each time", () => {
  const a: IAutoMovieCompositionSequence = emptyHumanActionChain();
  const b: IAutoMovieCompositionSequence = emptyHumanActionChain();
  assert.deepEqual(a, { type: "sequence", parts: [] });
  assert.notEqual(a.parts, b.parts);
});
