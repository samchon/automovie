import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { drawScenicContainerConstruction } from "./drawScenicContainerConstruction";
import { surfaceScenicContainerConstruction } from "./surfaceScenicContainerConstruction";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

test("lays an upright stacking rectangle of the given width and depth centred at the given height", (): void => {
  const { builder } = drawScenicContainerConstruction<"top">("plankCoffer", {}, 1);
  builder.box("body", AutoMovieEngineVector3.create(0.5, 0.3, 0.4), AutoMovieEngineVector3.create(0, 0.15, 0));
  surfaceScenicContainerConstruction(builder, "top", 0.3, 0.5, 0.4);
  const top: IAutoMovieAffordance = builder.build(8).affordance("top");
  assert.equal(top.kind, "stack-top");
  near(top.frame.translation, { x: 0, y: 0.3, z: 0 });
  near(AutoMovieEngineQuaternion.rotateVector(top.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 1, z: 0 });
  assert.deepEqual(top.extent, [
    { x: -0.25, y: 0, z: -0.2 },
    { x: 0.25, y: 0, z: -0.2 },
    { x: 0.25, y: 0, z: 0.2 },
    { x: -0.25, y: 0, z: 0.2 },
  ]);
});
