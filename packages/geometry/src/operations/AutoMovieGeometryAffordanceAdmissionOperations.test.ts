import { affordanceTravelRange } from "../internal/affordance-admission/affordanceTravelRange";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieModelJointKind, IAutoMovieModelPlaceJoint } from "@automovie/interface";

describe("Affordance validation", (): void => {
  test("affordanceTravelRange is the range an articulation may travel", (): void => {
    function affordance(
      kind: AutoMovieModelJointKind,
      extra: Partial<IAutoMovieModelPlaceJoint> = {},
    ): IAutoMovieModelPlaceJoint {
      return {
        id: kind,
        kind,
        frame: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        extent: null,
        ...extra,
      };
    }
    assert.deepEqual(
      [
        affordanceTravelRange(
          affordance("hinge", { endless: true }),
        ),
        affordanceTravelRange(
          affordance("hinge", { travel: 3, reverse: 3 }),
        ),
        affordanceTravelRange(
          affordance("hinge", { travel: 90, reverse: 30 }),
        ),
        affordanceTravelRange(
          affordance("slider", { travel: 0.25 }),
        ),
        affordanceTravelRange(
          affordance("slider", { travel: 0.01, reverse: 1 }),
        ),
        affordanceTravelRange(
          affordance("slider"),
        ),
      ],
      [
        { minimum: null, maximum: null },
        { minimum: -3, maximum: 3 },
        { minimum: -30, maximum: 90 },
        { minimum: 0, maximum: 0.25 },
        { minimum: -1, maximum: 0.01 },
        { minimum: 0, maximum: 0 },
      ],
      "the range of each statement",
    );
  });
});
