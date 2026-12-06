import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { liftLeafCorner } from "./liftLeafCorner";

test("subtracts half of each side from the box centre", (): void => {
  const corner = liftLeafCorner({
    id: "leaf",
    name: null,
    material: null,
    attachedBone: null,
    transform: AutoMovieArchetypeFrame.upright({ x: 0.25, y: 1, z: 0.5 }),
    geometry: { type: "primitive", shape: { type: "box", width: 0.5, height: 2, depth: 0.25 } },
  });
  assert.deepEqual(corner, { x: 0, y: 0, z: 0.375 });
});
