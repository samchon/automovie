import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import { toBodyEquineHeadReach } from "./toBodyEquineHeadReach";
import { toModelEquineHeadReach } from "./toModelEquineHeadReach";

describe("toModelEquineHeadReach", (): void => {
  const identity: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  const bars: IEquineHeadReachBars = {
    root: { x: 0, y: 1, z: 0 },
    neck: identity,
    poll: { x: 0, y: 1.6, z: 0.4 },
    head: identity,
    muzzle: 0.5,
    body: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
  };

  test("turns about the body's axes: a rest pitch about +X pitches about the yawed lateral", (): void => {
    const pitch: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90);
    // The yawed body's lateral is -Z; its up pitches to its forward, +X.
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(toModelEquineHeadReach(bars, pitch), { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 0 }, 1e-12));
  });

  test("round-trips with the body reading", (): void => {
    const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0.3, y: 0.9, z: -0.3 })(47);
    const vector: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.4 };
    const inBody: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(turn, toBodyEquineHeadReach(bars, vector));
    const inModel: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(toModelEquineHeadReach(bars, turn), vector);
    assert.ok(vclose(toBodyEquineHeadReach(bars, inModel), inBody, 1e-12));
  });
});
