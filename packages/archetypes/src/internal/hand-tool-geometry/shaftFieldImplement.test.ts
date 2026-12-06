import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeLongTool } from "../../props/AutoMovieArchetypeLongTool";
import { prepareLongImplementDraw } from "./prepareLongImplementDraw";
import { shaftFieldImplement } from "./shaftFieldImplement";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

test("holds the shaft two-handed at the middle of its span, as long as the span and as wide as the wrap", (): void => {
  const { builder } = prepareLongImplementDraw<"worm", AutoMovieArchetypeLongTool.Affordance>("worm", {}, 1);
  builder.rod("staff", 0.02, AutoMovieEngineVector3.create(0, 0, 0), AutoMovieEngineVector3.create(0, 2, 0));
  shaftFieldImplement(builder, 0.4, 1.9, 0.0175);
  const shaft: IAutoMovieAffordance = builder.build(1).affordance("shaft");
  near(shaft.frame.translation, { x: 0, y: 1.15, z: 0 });
  near(AutoMovieEngineQuaternion.rotateVector(shaft.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: -1 });
  near(AutoMovieEngineQuaternion.rotateVector(shaft.frame.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 });
  assert.equal(shaft.kind, "bar");
  assert.equal(shaft.grip, "two-hand");
  assert.equal(shaft.symmetry, "round");
  assert.equal(shaft.aperture, 0.035);
  assert.ok(Math.abs((shaft.length ?? NaN) - 1.5) <= 1e-12, `${shaft.length}`);
});
