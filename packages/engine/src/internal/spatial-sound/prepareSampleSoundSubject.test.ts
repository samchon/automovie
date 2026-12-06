import type { IAutoMovieSampledChannel } from "@automovie/interface";

import { createSoundPropagationTestInputs } from "../../../../../tooling/test-runner/src/support/engine/audio/createSoundPropagationTestInputs";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSampleSoundSubject } from "./prepareSampleSoundSubject";

test("selects a node's rest origin, then reads its authored motion and scale", () => {
  const source = createSoundPropagationTestInputs().minimalCompiled();
  const read = prepareSampleSoundSubject(source, "actor", [
    "node:actor:scale",
    "node:actor:translation",
  ]);
  assert.deepEqual(read(0, []), {
    centroid: { x: 4, y: 0, z: 0 },
    count: 1,
    variance: 0,
    model: "actor-model",
    scale: 1,
    moving: false,
  });
  const translation: IAutoMovieSampledChannel = {
    channel: { kind: "node", node: "actor", path: "translation" },
    value: [6, 3, 2],
  };
  const scale: IAutoMovieSampledChannel = {
    channel: { kind: "node", node: "actor", path: "scale" },
    value: [1, -4, 2],
  };
  const sampled = read(0.2, [scale, translation]);
  assert.deepEqual(sampled, {
    centroid: { x: 6, y: 3, z: 2 },
    count: 1,
    variance: 0,
    model: "actor-model",
    scale: 4,
    moving: true,
  });
  translation.value[0] = 100;
  assert.equal(sampled?.centroid.x, 6);
});

test("keeps an unresolved id absent when a different node has a live sample", () => {
  const source = createSoundPropagationTestInputs().minimalCompiled();
  const read = prepareSampleSoundSubject(source, "missing", [
    "node:actor:translation",
  ]);
  assert.equal(read(1, [{
    channel: { kind: "node", node: "actor", path: "translation" },
    value: [1, 2, 3],
  }]), undefined);
});
