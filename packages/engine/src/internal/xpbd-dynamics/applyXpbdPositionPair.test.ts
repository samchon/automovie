import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { applyXpbdPositionPair } from "./applyXpbdPositionPair";

describe("applyXpbdPositionPair", () => {
  const body = (inverseMass: number, dynamic: boolean = true) => ({
    dynamic,
    center: { x: 0, y: 0, z: 0 },
    orientation: { x: 0, y: 0, z: 0, w: 1 },
    inverseMass: () => inverseMass,
    frozenInverseInertia: (v: IAutoMovieVector3): IAutoMovieVector3 => v,
  });

  test("moves the first body along the correction and the second against it", () => {
    const first = body(0.5);
    const second = body(0.25);
    // Arms along the correction leave the orientations alone.
    applyXpbdPositionPair(
      first as unknown as AutoMovieEngineXpbdBody,
      second as unknown as AutoMovieEngineXpbdBody,
      { x: 0, y: 4, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: -1, z: 0 },
    );
    assert.deepEqual(first.center, { x: 0, y: 2, z: 0 });
    assert.deepEqual(second.center, { x: 0, y: -1, z: 0 });
  });

  test("leaves a kinematic body and the world in place", () => {
    const first = body(1);
    const kinematic = body(1, false);
    applyXpbdPositionPair(
      first as unknown as AutoMovieEngineXpbdBody,
      kinematic as unknown as AutoMovieEngineXpbdBody,
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 0 },
    );
    assert.deepEqual(first.center, { x: 1, y: 0, z: 0 });
    assert.deepEqual(kinematic.center, { x: 0, y: 0, z: 0 });
    applyXpbdPositionPair(first as unknown as AutoMovieEngineXpbdBody, null, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
    assert.deepEqual(first.center, { x: 2, y: 0, z: 0 });
  });
});
