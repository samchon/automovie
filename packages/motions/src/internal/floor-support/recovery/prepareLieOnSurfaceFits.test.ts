import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { ILieOnSurfaceFitsBody } from "./ILieOnSurfaceFitsBody";
import { prepareLieOnSurfaceFits } from "./prepareLieOnSurfaceFits";

describe("prepareLieOnSurfaceFits", () => {
  // A 1.7 m body whose shoulder joints stand 0.4 m apart, each arm 0.05 m in radius: lying takes
  // 1.75 m by 0.6 m with a 0.05 m margin.
  const rest: (IAutoMovieVector3 | undefined)[] = [];
  rest[AutoMovieEngineBoneIndex.leftUpperArm] = { x: 0.2, y: 1.4, z: 0 };
  rest[AutoMovieEngineBoneIndex.rightUpperArm] = { x: -0.2, y: 1.4, z: 0 };
  const body: ILieOnSurfaceFitsBody = { measure: { stature: 1.7, upperArmRadius: 0.05 }, rest };
  const fits = prepareLieOnSurfaceFits(body, 0.05);
  function refused(axis: string, minimum: number) {
    return (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "reach" &&
      error.axis === axis &&
      error.feasible?.kind === "range" &&
      Math.abs(error.feasible.minimum! - minimum) <= 1e-12;
  }

  test("admits a surface a body and its margins fit on", () => {
    fits({ depth: 1.76, width: 0.61 });
  });

  test("refuses a surface shorter than the body and its margin, naming the length it needs", () => {
    assert.throws(() => fits({ depth: 1.74, width: 2 }), refused("length", 1.75));
    assert.throws(() => fits({ width: 2 }), refused("length", 1.75));
  });

  test("refuses a surface narrower than the shoulders, their flesh and both margins", () => {
    assert.throws(() => fits({ depth: 2, width: 0.59 }), refused("width", 0.6));
    assert.throws(() => fits({ depth: 2 }), refused("width", 0.6));
  });
});
