import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineHeadClearanceSegment } from "./IEquineHeadClearanceSegment";
import { requireClearEquineHeadClearance } from "./requireClearEquineHeadClearance";

const HEAD: IEquineHeadClearanceSegment = { id: "head", from: { x: 0, y: 1, z: 0 }, to: { x: 0, y: 1, z: 0.5 }, radius: 0.125 };

function forearm(x: number): IEquineHeadClearanceSegment {
  return { id: "leftForeRadius", from: { x, y: 0.5, z: 0.25 }, to: { x, y: 1.5, z: 0.25 }, radius: 0.0625 };
}

describe("requireClearEquineHeadClearance", (): void => {
  // Binary-exact radii and offsets make the touching case exact.
  test("admits bars apart or exactly touching", (): void => {
    assert.doesNotThrow(() => requireClearEquineHeadClearance("horse", HEAD, forearm(0.25), { x: 0, y: 0, z: 1 }));
    assert.doesNotThrow(() => requireClearEquineHeadClearance("horse", HEAD, forearm(0.1875), { x: 0, y: 0, z: 1 }));
  });

  test("refuses an overlap on the target axis by its depth", (): void => {
    assert.throws(
      () => requireClearEquineHeadClearance("horse", HEAD, forearm(0.125), { x: 0, y: 0, z: 1 }),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.axis === "target" &&
        error.archetype === "horse" &&
        error.reason.startsWith("the head reaches the target only through the leftForeRadius, by 0.0625 m"),
    );
  });
});
