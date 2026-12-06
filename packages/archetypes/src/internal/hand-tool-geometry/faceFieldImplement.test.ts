import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeLongTool } from "../../props/AutoMovieArchetypeLongTool";
import { faceFieldImplement } from "./faceFieldImplement";
import { prepareLongImplementDraw } from "./prepareLongImplementDraw";

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

function face(direction: "normal" | "along"): IAutoMovieAffordance {
  const { builder } = prepareLongImplementDraw<"worm", AutoMovieArchetypeLongTool.Affordance>("worm", {}, 1);
  builder.rod("staff", 0.02, AutoMovieEngineVector3.create(0, 0, 0), AutoMovieEngineVector3.create(0, 2, 0));
  faceFieldImplement(builder, direction);
  return builder.build(1).affordance("face");
}

test("faces the implement's end down its axis at the origin", (): void => {
  for (const direction of ["normal", "along"] satisfies ("normal" | "along")[]) {
    const made: IAutoMovieAffordance = face(direction);
    near(made.frame.translation, { x: 0, y: 0, z: 0 });
    near(AutoMovieEngineQuaternion.rotateVector(made.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: -1, z: 0 });
    near(AutoMovieEngineQuaternion.rotateVector(made.frame.rotation, { x: 1, y: 0, z: 0 }), { x: 1, y: 0, z: 0 });
    assert.equal(made.kind, "surface");
    assert.equal(made.direction, direction);
    assert.equal(made.extent, null);
  }
});
