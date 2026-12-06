import { AutoMovieEngineNavigationMesh } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readHumanWalkPath } from "./readHumanWalkPath";

function flatFloorMesh(): AutoMovieEngineNavigationMesh.IPrepared {
  const points: readonly IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 10, y: 0, z: 0 },
    { x: 10, y: 0, z: 10 },
    { x: 0, y: 0, z: 10 },
  ];
  const result = AutoMovieEngineNavigationMesh.prepare({
    area: {
      outer: {
        points,
        plan: points.map((p: IAutoMovieVector3) => ({ x: p.x, y: p.z })),
        doubleArea: 200,
      },
      holes: [],
    },
    radius: 0.3,
    height: 1.7,
  });
  if (!result.success) throw new Error("expected valid flat floor mesh");
  return result.value;
}

describe("readHumanWalkPath", () => {
  test("omits the starting waypoint and returns the remaining continuous floor waypoints", () => {
    const mesh = flatFloorMesh();
    const from: IAutoMovieVector3 = { x: 1, y: 0, z: 1 };
    const to: IAutoMovieVector3 = { x: 7, y: 0, z: 8 };
    const path = readHumanWalkPath({ mesh, from, to });
    assert.ok(path.length >= 1);
    assert.ok(vclose(path.at(-1)!, to, 1e-6));
  });

  test("refuses a zero-length route or a destination off the navigation mesh", () => {
    const mesh = flatFloorMesh();
    assert.throws(
      () =>
        readHumanWalkPath({
          mesh,
          from: { x: 2, y: 0, z: 2 },
          to: { x: 2, y: 0, z: 2 },
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "path",
    );
    assert.throws(
      () =>
        readHumanWalkPath({
          mesh,
          from: { x: 2, y: 0, z: 2 },
          to: { x: 50, y: 0, z: 50 },
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal && error.kind === "reach",
    );
  });
});
