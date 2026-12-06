import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineHeadReachTurn } from "./IEquineHeadReachTurn";
import { prepareLegEquineHeadTrajectory } from "./prepareLegEquineHeadTrajectory";

const LATERAL: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const pitch = AutoMovieEngineQuaternion.prepareAxisAngle(LATERAL);

describe("prepareLegEquineHeadTrajectory", (): void => {
  const from: IEquineHeadReachTurn = { neck: pitch(10), head: pitch(-20) };
  const to: IEquineHeadReachTurn = { neck: pitch(50), head: pitch(40) };
  const leg = prepareLegEquineHeadTrajectory(from, to);

  test("leaves its start and reaches its goal", (): void => {
    assert.ok(qclose(leg(0).neck, from.neck, 1e-12) && qclose(leg(0).head, from.head, 1e-12));
    assert.ok(qclose(leg(1).neck, to.neck, 1e-12) && qclose(leg(1).head, to.head, 1e-12));
  });

  test("turns each bar evenly about the shared axis", (): void => {
    const half: IEquineHeadReachTurn = leg(0.5);
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(half.neck, up), AutoMovieEngineQuaternion.rotateVector(pitch(30), up), 1e-12));
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(half.head, up), AutoMovieEngineQuaternion.rotateVector(pitch(10), up), 1e-12));
  });
});
