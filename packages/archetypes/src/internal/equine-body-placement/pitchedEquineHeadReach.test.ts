import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";
import { pitchedEquineHeadReach } from "./pitchedEquineHeadReach";

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

function bars(body: IEquineHeadReachBars["body"]): IEquineHeadReachBars {
  const identity = AutoMovieEngineQuaternion.identity();
  return { root: { x: 0, y: 1, z: 0.6 }, neck: identity, poll: { x: 0, y: 1.6, z: 1 }, head: identity, muzzle: 0.55, body };
}

describe("pitchedEquineHeadReach", (): void => {
  test("pitches the neck by its angle and the head by both about the lateral axis", (): void => {
    const turn: IEquineHeadReachTurn = pitchedEquineHeadReach(bars(AutoMovieEngineQuaternion.identity()), 30, 60);
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(turn.neck, UP), { x: 0, y: Math.cos(Math.PI / 6), z: Math.sin(Math.PI / 6) }, 1e-12));
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(turn.head, UP), { x: 0, y: 0, z: 1 }, 1e-12));
  });

  test("pitches about the body's turned lateral axis", (): void => {
    // The body yawed a quarter turn carries its lateral +X to -Z.
    const yawed = AutoMovieEngineQuaternion.prepareAxisAngle(UP)(90);
    const turn: IEquineHeadReachTurn = pitchedEquineHeadReach(bars(yawed), 90, 0);
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(turn.neck, { x: 0, y: 0, z: -1 }), { x: 0, y: 0, z: -1 }, 1e-12));
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(turn.neck, UP), { x: 1, y: 0, z: 0 }, 1e-12));
  });
});
