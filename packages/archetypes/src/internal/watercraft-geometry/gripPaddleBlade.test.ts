import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCanoePaddle } from "../../vehicles/AutoMovieArchetypeCanoePaddle";
import { gripPaddleBlade } from "./gripPaddleBlade";

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
}

/** A 31 mm, 0.14 m grip at x 0.3 along the shaft, its up given or left to the default. */
function grip(up?: IAutoMovieVector3): IAutoMovieAffordance {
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
  gripPaddleBlade(builder, "shaftGrip", { x: 0.3, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, 0.031, 0.14, up);
  return builder.build(1).affordance("shaftGrip");
}

describe("gripPaddleBlade", (): void => {
  test("holds a round power grip along the shaft, thumb side toward it, up world +Y by default", (): void => {
    const handle: IAutoMovieAffordance = grip();
    assert.equal(handle.kind, "handle");
    assert.equal(handle.symmetry, "round");
    assert.equal(handle.grip, "power");
    nearVector(handle.frame.translation, 0.3, 0, 0);
    nearVector(AutoMovieArchetypeFrame.axis(handle.frame, "x"), 1, 0, 0);
    nearVector(AutoMovieArchetypeFrame.axis(handle.frame, "y"), 0, 1, 0);
    near(handle.aperture, 0.031);
    near(handle.length, 0.14);
  });

  test("takes a given up", (): void => {
    nearVector(AutoMovieArchetypeFrame.axis(grip({ x: 0, y: 0, z: 1 }).frame, "y"), 0, 0, 1);
  });
});
