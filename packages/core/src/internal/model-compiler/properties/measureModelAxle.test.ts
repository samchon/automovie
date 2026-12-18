import type {
  IAutoMovieAffordance,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { measureModelAxle } from "./measureModelAxle";

/** A quarter turn about Z takes a knob's Y to the model's X. */
const ACROSS: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: -Math.SQRT1_2,
  w: Math.SQRT1_2,
};

function site(
  id: string,
  translation: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion = ACROSS,
  kind: IAutoMovieAffordance["kind"] = "knob",
): IAutoMovieAffordance {
  return {
    id,
    kind,
    frame: { translation, rotation, scale: { x: 1, y: 1, z: 1 } },
    extent: null,
  };
}

describe("measureModelAxle", () => {
  const left = site("left", { x: -0.6, y: 0.4, z: -0.2 });
  const right = site("right", { x: 0.6, y: 0.4, z: -0.2 });

  it("gives the middle of two wheels on one transverse axle", () => {
    const pivot = site("turn", { x: 0, y: 0.4, z: -0.2 }, { x: 0, y: 0, z: 0, w: 1 }, "hinge");
    assert.deepEqual(measureModelAxle("cart", left, right, pivot), {
      success: true,
      value: { x: 0, y: 0.4, z: -0.2 },
    });
  });

  it("refuses a skewed pair on the right wheel", () => {
    const result = measureModelAxle(
      "cart",
      left,
      site("right", { x: 0.6, y: 0.4, z: -0.1 }),
    );
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map((error) => [error.path, error.reason]),
      [["right", "The declared towing wheels must share one transverse axle"]],
    );
    assert.equal(
      result.errors[0]!.fix,
      "align right with left in height and depth and leave a positive track width",
    );
    // Two centres at one place leave no track.
    assert.ok(!measureModelAxle("cart", left, site("right", left.frame.translation)).success);
  });

  it("reports every wheel on the floor or spinning off the axle", () => {
    const result = measureModelAxle(
      "cart",
      site("left", { x: -0.6, y: 0, z: 0 }, ACROSS, "wheel"),
      site("right", { x: 0.6, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }),
    );
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map((error) => [error.path, error.reason]),
      [
        ["left", "Towing requires actual wheel centres with positive ground clearance"],
        ["left", "Declared towing wheel spins must rotate about the transverse axle"],
        ["right", "Towing requires actual wheel centres with positive ground clearance"],
        ["right", "Declared towing wheel spins must rotate about the transverse axle"],
      ],
    );
    assert.ok(result.errors.every((error) => error.kind === "affordance" && error.archetype === "cart"));
  });

  it("refuses a steering site off the axle's middle", () => {
    const result = measureModelAxle(
      "cart",
      left,
      right,
      site("turn", { x: 0, y: 0.4, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "hinge"),
    );
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map((error) => [error.path, error.reason]),
      [["turn", "The actual front steering pivot must lie on the declared wheel axle"]],
    );
  });
});
