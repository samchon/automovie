import assert from "node:assert/strict";
import { test } from "vitest";

import { garment } from "./garment";

test("panel seams preserve shared particles and right-continuous attachment", () => {
  const input = {
    subject: "cape", item: "cape", cut: "coat", material: "cloth",
    topology: {
      masses: [1, 1, 1, 1], particles: [0, 1, 2, 2, 1, 3], indices: [0, 1, 2, 3, 4, 5],
      panels: ["a", "a", "a", "b", "b", "b"], seams: [], rims: [],
      flat: [0, 1, 2, 3, 4, 5].map((x) => ({ x, y: 0 })),
    },
    samples: ["hanger", "hand", "floor"].map((support, time) => ({
      support, time, positions: [0, 0, time, 1, 0, time, 0, 1, time, 1, 1, time],
    })),
  };
  const result = garment(input);
  assert.ok(result.success);
  input.samples[1]!.positions.length = 0;
  assert.equal(garment(input).success, false);
  const { sample } = result.value;
  const half = sample(0.5)!;
  assert.equal(half.support, "hanger");
  assert.deepEqual(half.surface.mesh.physicalVertices?.vertices, input.topology.particles);
  assert.deepEqual(half.surface.mesh.positions.slice(6, 12), [0, 1, 0.5, 0, 1, 0.5]);
  assert.equal(sample(1)?.support, "hand");
  assert.equal(sample(2)?.support, "floor");
  assert.equal(sample(3), null);
});
