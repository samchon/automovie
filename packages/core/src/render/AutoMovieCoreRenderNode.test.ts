import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreRenderNode } from "../index";

test("the render node-name builders prefix an owner id with its kind", (): void => {
  assert.deepEqual(
    [
      AutoMovieCoreRenderNode.autoMovieFlameNodeName("torch", "cue1"),
      AutoMovieCoreRenderNode.autoMovieSurfaceGraphicNodeName("wall", "sign"),
    ],
    ["flame:torch/cue1", "surface-graphic:wall/sign"],
    "two-part names",
  );
  assert.deepEqual(
    [
      AutoMovieCoreRenderNode.autoMovieFluidSurfaceNodeName("lake"),
      AutoMovieCoreRenderNode.autoMoviePlantingNodeName("orchard"),
      AutoMovieCoreRenderNode.autoMovieSoftBodyNodeName("cloth"),
    ],
    ["water:lake", "planting:orchard", "soft:cloth"],
    "one-part names",
  );
});
