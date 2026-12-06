import type { IAutoMovieComposition } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanActionChainParts } from "./readHumanActionChainParts";

test("reads a sequence's own parts without rewrapping it", () => {
  const parts: readonly IAutoMovieComposition[] = [{ type: "parallel", parts: [] }];
  assert.equal(readHumanActionChainParts({ type: "sequence", parts }), parts);
});

test("reads another node as a sequence of itself", () => {
  const node: IAutoMovieComposition = { type: "parallel", parts: [] };
  const parts: readonly IAutoMovieComposition[] = readHumanActionChainParts(node);
  assert.equal(parts.length, 1);
  assert.equal(parts[0], node);
});
