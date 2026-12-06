import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineMotionChain } from "../../motion/AutoMovieEngineMotionChain";
import { chainPrepareReach } from "./chainPrepareReach";
import { chainPrepareReachAttitude } from "./chainPrepareReachAttitude";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const DOWN: IAutoMovieVector3 = { x: 0, y: -0.45, z: 0 };
const PARENT: IAutoMovieRigidTransform = { position: ORIGIN, rotation: IDENTITY };

/** Two 0.45 m links hanging from the parent, the point at the tip's end. */
const PROPS: Pick<IAutoMovieMotionChain.IReach, "chain" | "point" | "solver"> = {
  chain: [ORIGIN, DOWN].map((position, i) => ({
    link: `link${i}`,
    rest: { position, rotation: IDENTITY },
    limit: { type: "cone", swing: 170, twist: { min: -180, max: 180 } },
  })),
  point: DOWN,
  solver: { type: "fabrik", iterations: 32, tolerance: 1e-9 },
};

type Goal = AutoMovieEngineMotionChain.IReachGoal & { rotation: IAutoMovieQuaternion };

/** A goal whose target counts its reads. */
function counted(target: IAutoMovieVector3): { goal: Goal; reads: () => number } {
  let reads: number = 0;
  return {
    goal: {
      base: [IDENTITY, IDENTITY],
      parent: PARENT,
      get target(): IAutoMovieVector3 {
        ++reads;
        return target;
      },
      rotation: IDENTITY,
    },
    reads: (): number => reads,
  };
}

describe("chainPrepareReachAttitude", () => {
  const reach = chainPrepareReach(PROPS);
  const attitude = chainPrepareReachAttitude(PROPS);

  test("returns the kept attitude exactly as the reach does", () => {
    // Hanging straight, the asked identity attitude lands the point at 0.9 m.
    const goal: Goal = counted({ x: 0, y: -0.9, z: 0 }).goal;
    const kept = attitude(goal);

    assert.ok(kept.residual <= 1e-9);
    assert.deepEqual(kept, reach(goal));
  });

  test("returns a missed attitude with its residual and runs no free solve", () => {
    // The identity attitude puts the tip's origin 0.35 m from the root joint,
    // short of the upper link's 0.45 m.
    const target: IAutoMovieVector3 = { x: 0.3, y: -0.6, z: 0.1 };
    const missed = counted(target);
    const result = attitude(missed.goal);

    assert.ok(result.residual > 1e-3);
    assert.equal(typeof result.turn, "number");
    // One read places the tip's origin and one measures the residual.
    assert.equal(missed.reads(), 2);

    // The reach replaces the miss by the free solve, which reads the target
    // on every pass.
    const fallback = counted(target);
    const free = reach(fallback.goal);
    assert.ok(fallback.reads() > 2);
    const { rotation: _rotation, ...unasked } = fallback.goal;
    const { turn, ...solved } = free;
    assert.deepEqual(solved, reach({ ...unasked, target }));
    assert.equal(typeof turn, "number");
  });
});
