import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createEaselArchetype } from "./createEaselArchetype";

describe("createEaselArchetype", (): void => {
  test("rests the canvas on the ledge and faces its whole front toward -Z", (): void => {
    const easel = createEaselArchetype();
    const canvas = { x: archetypeExtent(easel, "x", ["canvas"]), y: archetypeExtent(easel, "y", ["canvas"]), z: archetypeExtent(easel, "z", ["canvas"]) };
    assert.ok(Math.abs(archetypeExtent(easel, "y", ["ledge"]).high - canvas.y.low) <= 1e-12, "on the ledge");
    const face = easel.affordance("canvas");
    assert.ok(Math.abs(face.frame.translation.z - canvas.z.low) <= 1e-12);
    assert.ok(Math.abs(face.frame.translation.y - (canvas.y.low + canvas.y.high) / 2) <= 1e-12);
    assert.ok(Math.abs(AutoMovieEngineQuaternion.rotateVector(face.frame.rotation, { x: 0, y: 1, z: 0 }).z + 1) <= 1e-12);
    assert.ok(Math.abs((face.width ?? 0) - canvas.x.size) <= 1e-12 && Math.abs((face.depth ?? 0) - canvas.y.size) <= 1e-12);
  });

  test("stands both legs on the floor, beside and above the canvas", (): void => {
    const easel = createEaselArchetype({ id: "easel" });
    const canvas = { x: archetypeExtent(easel, "x", ["canvas"]), y: archetypeExtent(easel, "y", ["canvas"]) };
    for (const leg of ["leg-1", "leg1"]) {
      const y = archetypeExtent(easel, "y", [leg]);
      assert.ok(Math.abs(y.low) <= 1e-12 && y.high > canvas.y.high, `${leg} height`);
    }
    assert.ok(archetypeExtent(easel, "x", ["leg1"]).high > canvas.x.high && archetypeExtent(easel, "x", ["leg-1"]).low < canvas.x.low);
  });
});
