import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanFitTargetSlopesNormal } from "./prepareHumanFitTargetSlopesNormal";
import { prepareHumanFitTargetsTilt } from "./prepareHumanFitTargetsTilt";

describe("prepareHumanFitTargetSlopesNormal", () => {
  test("returns empty for zero twists, projects orthogonally when parallel, and throws when antiparallel", () => {
    const goal = { local: { x: 0, y: 1, z: 0 }, world: { x: 0, y: 1, z: 0 } };
    const slopes = prepareHumanFitTargetSlopesNormal(goal);
    const id = AutoMovieEngineQuaternion.identity();

    assert.deepEqual(slopes(id, []), []);

    // Parallel (w === n === +Y): derivative strips the component along w.
    const [parallel] = slopes(id, [
      { linear: { x: 0, y: 0, z: 0 }, angular: { x: 2, y: 5, z: -3 } },
    ]);
    assert.ok(vclose(parallel!, { x: 2, y: 0, z: -3 }, 1e-12));

    // Antiparallel (180 deg about X flips +Y to -Y): must throw.
    const flipped = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(180);
    assert.throws(
      () => slopes(flipped, [{ linear: { x: 0, y: 0, z: 0 }, angular: { x: 1, y: 0, z: 0 } }]),
      /non-antiparallel/,
    );
  });

  test("matches the central finite difference of the normal tilt error at a general 3D rotation", () => {
    const goal = {
      local: { x: 0, y: 0, z: 1 },
      world: AutoMovieEngineVector3.normalize({ x: 1, y: 2, z: 1 }),
    };
    const slopes = prepareHumanFitTargetSlopesNormal(goal);
    const tilt = prepareHumanFitTargetsTilt({
      bone: "rightHand",
      goal: { x: 0, y: 0, z: 0 },
      normal: goal,
    });
    const rot: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(35),
        AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-25),
      ),
    );
    const angular: IAutoMovieVector3 = { x: 0.7, y: -1.1, z: 0.4 };
    const [analytic] = slopes(rot, [{ linear: { x: 0, y: 0, z: 0 }, angular }]);

    const eps: number = 1e-6;
    const axis = AutoMovieEngineVector3.normalize(angular);
    const speed: number = AutoMovieEngineVector3.length(angular);
    const deg: number = (speed * eps * 180) / Math.PI;
    const plus = tilt(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle(axis)(deg),
        rot,
      ),
    );
    const minus = tilt(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.prepareAxisAngle(axis)(-deg),
        rot,
      ),
    );
    const numeric: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(plus, minus),
      1 / (2 * eps),
    );
    assert.ok(vclose(analytic!, numeric, 1e-6));
  });
});
