import {
  AutoMovieEngineKinematicsChains,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieTwoBoneArticulation,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

export function test_engine_kinematics_two_bone_chain_articulation(): void {
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  function bone(y: number) {
    return {
      worldPosition: { x: 0, y, z: 0 },
      worldRotation: identity,
    };
  }
  const chain = { upper: bone(0), lower: bone(-1), end: { x: 0, y: -2, z: 0 } };
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  function end(a: IAutoMovieTwoBoneArticulation): IAutoMovieVector3 {
    const mid: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      a.upper,
      down,
    );
    return AutoMovieEngineVector3.add(
      mid,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.multiply(a.upper, a.lower),
        down,
      ),
    );
  }
  function close(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
    return AutoMovieEngineVector3.distance(a, b) <= 1e-12;
  }
  const prepared = AutoMovieEngineKinematicsChains.prepareTwoBoneChainArticulation(
    chain,
  )!;
  function solve(
    target: IAutoMovieVector3,
    bendNormal?: IAutoMovieVector3,
  ): IAutoMovieTwoBoneArticulation {
    return prepared.target(target)!.solve(bendNormal);
  }

  // 1.
  const straight: IAutoMovieTwoBoneArticulation = solve({ x: 0, y: -2, z: 0 });
  assert.ok(
    [straight.upper, straight.lower].every((q: IAutoMovieQuaternion): boolean => Math.abs(Math.abs(q.w) - 1) <= 1e-12),
    "identity",
  );

  // 2.
  const target: IAutoMovieVector3 = { x: 1, y: -1, z: 0 };
  assert.ok(close(end(solve(target)), target), "lands");
  assert.ok(
    close(AutoMovieEngineQuaternion.rotateVector(solve(target).upper, down), {
    x: 0,
    y: -1,
    z: 0,
}),
    "bends down",
  );
  assert.ok(close(end(solve(target, { x: 0, y: 0, z: 1 })), target), "lands with normal");

  // 3.
  assert.ok(close(end(solve({ x: 0, y: -5, z: 0 })), { x: 0, y: -2, z: 0 }), "shell");

  // 4.
  assert.deepEqual(
    [
    prepared.target({ x: 0, y: 0, z: 0 }),
    AutoMovieEngineKinematicsChains.prepareTwoBoneChainArticulation({
        ...chain,
        lower: bone(0),
    }),
    AutoMovieEngineKinematicsChains.prepareTwoBoneChainArticulation({
        ...chain,
        end: { x: 0, y: -1, z: 0 },
    }),
],
    [null, null, null],
    "degenerate",
  );
}
