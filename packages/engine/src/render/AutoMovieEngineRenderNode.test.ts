import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineRenderNode } from "../index";

test("the render node-name builders prefix an owner id with its kind", (): void => {
  assert.deepEqual(
    [
      AutoMovieEngineRenderNode.autoMovieFlameNodeName("torch", "cue1"),
      AutoMovieEngineRenderNode.autoMovieSurfaceGraphicNodeName("wall", "sign"),
    ],
    ["flame:torch/cue1", "surface-graphic:wall/sign"],
    "two-part names",
  );
  assert.deepEqual(
    [
      AutoMovieEngineRenderNode.autoMovieFluidSurfaceNodeName("lake"),
      AutoMovieEngineRenderNode.autoMoviePlantingNodeName("orchard"),
      AutoMovieEngineRenderNode.autoMovieSoftBodyNodeName("cloth"),
    ],
    ["water:lake", "planting:orchard", "soft:cloth"],
    "one-part names",
  );
});
