import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineResolve } from "../../../index";
import { placementChildNode } from "./placementChildNode";

test("qualifies a local node and preserves an already nested placement ID", () => {
  assert.equal(
    AutoMovieEngineResolve.placementChildNode("set-14", "front-wheel"),
    "set-14/front-wheel",
  );
  assert.equal(placementChildNode("bay/left", "wheel.rear"), "bay/left/wheel.rear");
});
