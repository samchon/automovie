import { Document, type AnimationSampler, type Node } from "@gltf-transform/core";

import { assert, test } from "../../../../../test/src/support/unit";
import { ingestGltfDocument } from "./ingestGltfDocument";

test("keeps a variable-width morph track on its authored clock with linear interpolation", (): void => {
  const document: Document = new Document();
  document.createNode("first");
  const actor: Node = document.createNode("actor");
  const sampler: AnimationSampler = document.createAnimationSampler()
    .setInput(document.createAccessor().setType("SCALAR").setArray(new Float32Array([0.5, 2])))
    .setOutput(document.createAccessor().setType("SCALAR").setArray(new Float32Array([0, 1, 0.75, 0.25])));
  document.createAnimation("expression")
    .addSampler(sampler)
    .addChannel(document.createAnimationChannel().setTargetNode(actor).setTargetPath("weights").setSampler(sampler));
  assert.deepEqual(ingestGltfDocument(document).clips, [{
    id: "clip_0",
    name: "expression",
    duration: 2,
    loop: "none",
    tracks: [{
      channel: { kind: "node", node: "node_1", path: "weights" },
      interpolation: "linear",
      times: [0.5, 2],
      values: [0, 1, 0.75, 0.25],
    }],
  }]);
});
