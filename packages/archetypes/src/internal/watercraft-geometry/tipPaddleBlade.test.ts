import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCanoePaddle } from "../../vehicles/AutoMovieArchetypeCanoePaddle";
import { tipPaddleBlade } from "./tipPaddleBlade";

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

/** The tip face of a 0.2 m wide blade ending at x -0.7, pointing `direction`. */
function tip(direction: number): IAutoMovieAffordance {
  const builder = new AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCanoePaddle.Affordance,
    AutoMovieArchetypeCanoePaddle.Dimension
  >({
    id: "paddle",
    name: "canoe paddle",
    material: "wood",
    draw: new AutoMovieArchetypeDrawSession("canoePaddle", AutoMovieArchetypeCanoePaddle.UNITS, undefined),
  });
  builder.rod("shaft", 0.015, { x: -0.7, y: 0, z: 0 }, { x: 0.7, y: 0, z: 0 });
  tipPaddleBlade(builder, "bladeTip", -0.7, direction, 0.2);
  return builder.build(1).affordance("bladeTip");
}

describe("tipPaddleBlade", (): void => {
  test("faces the tip away from the shaft, across the blade's 9 mm edge and two-thirds of its width", (): void => {
    for (const direction of [1, -1]) {
      const face: IAutoMovieAffordance = tip(direction);
      assert.equal(face.kind, "surface");
      near(face.frame.translation.x, -0.7);
      near(face.frame.translation.y, 0);
      near(face.frame.translation.z, 0);
      near(AutoMovieArchetypeFrame.axis(face.frame, "y").x, direction);
      near(AutoMovieArchetypeFrame.axis(face.frame, "x").z, 1);
      near(face.depth, 0.009);
      near(face.width, 0.132);
    }
  });
});
