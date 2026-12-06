import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { facingUp } from "./facingUp";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

describe("facingUp", () => {
  test("lays the palm's outward +Y along every unit facing", () => {
    const r: number = Math.SQRT1_2;
    for (const facing of [
      { x: 0, y: 0, z: 1 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: r, z: r },
      { x: -r, y: -r, z: 0 },
      { x: 0.48, y: 0.6, z: -0.64 },
    ] satisfies IAutoMovieVector3[]) {
      const turn: IAutoMovieQuaternion = facingUp(facing);
      assert.ok(
        vclose(AutoMovieEngineQuaternion.rotateVector(turn, UP), facing),
        `${facing.x}, ${facing.y}, ${facing.z}`,
      );
    }
  });

  test("takes the shortest arc, leaving the facing-perpendicular axis fixed", () => {
    // The turn's axis is up × facing, so that axis is not moved.
    const facing: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    const axis: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    assert.ok(
      vclose(AutoMovieEngineQuaternion.rotateVector(facingUp(facing), axis), axis),
    );
  });

  test("keeps the palm unturned along +Y and flips it about X along -Y", () => {
    const side: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    assert.ok(
      vclose(AutoMovieEngineQuaternion.rotateVector(facingUp(UP), side), side),
    );
    const down: IAutoMovieQuaternion = facingUp({ x: 0, y: -1, z: 0 });
    assert.ok(
      vclose(AutoMovieEngineQuaternion.rotateVector(down, UP), {
        x: 0,
        y: -1,
        z: 0,
      }),
    );
    // A half turn about X sends +Z to -Z and keeps +X.
    assert.ok(
      vclose(AutoMovieEngineQuaternion.rotateVector(down, side), {
        x: 0,
        y: 0,
        z: -1,
      }),
    );
    assert.ok(
      vclose(AutoMovieEngineQuaternion.rotateVector(down, { x: 1, y: 0, z: 0 }), {
        x: 1,
        y: 0,
        z: 0,
      }),
    );
  });
});
