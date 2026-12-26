import type { IAutoMovieResolvedPose, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { goalOnValue } from "../test/trial/goalOnValue";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { beginPose } from "./beginPose";
import { readState } from "./readState";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";
import { tryDirect } from "./tryDirect";

describe("tryDirect early exit on conflicting or stagnant unmet poses", (): void => {
  test("exits early instead of burning 12 rounds when a lower-rank bend rule conflicts with a higher-rank wish", (): void => {
    const rig: IAutoMovieRig = drawChain(
      "arm",
      [
        { length: 0.5, freedom: { range: { least: -150, most: 150 } } },
        { length: 0.5, freedom: { range: { least: 15, most: 150 }, rest: 20 } },
        { length: 0.4, freedom: { range: { least: -150, most: 150 } } },
      ],
      {
        ends: [
          {
            id: "reach",
            from: "base",
            site: "tip",
            rest: { position: { x: 0, y: 1.4, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            // Bend wants joint-2 toward -Z, conflicting with joint-2's lower bound of +15 deg (+Z).
            bend: { type: "toward", joint: "joint-2", direction: { x: 0, y: 0, z: -1 } },
          },
        ],
      },
    );
    const stated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [
        wishFrame({
          id: "tip",
          of: { type: "body", body: "arm", frame: "tip" },
          hold: { y: 1.15, z: 0.25 },
          rank: 10,
        }),
      ],
    });
    const base = askPose(stated);
    const near: IAutoMovieResolvedPose = {
      bodies: base.near.bodies.map((one) => ({
        ...one,
        values: Float64Array.of(0, 20, 0),
      })),
    };
    const problem = stateProblem({ ...base, near, habits: Int32Array.of(0, 1, 2), rounds: 20 });
    const begun = readState(problem, beginPose(problem), undefined, true);
    const direct = tryDirect(problem, begun, 20);
    assert.equal(direct.state, null, "conflicting phase-3 bend row cannot be met simultaneously");
    assert.ok(
      direct.rounds <= 5,
      `tryDirect must hand off early on conflicting bend row instead of burning 12 rounds (got ${direct.rounds})`,
    );

    const searched = searchPose(problem);
    assert.equal(searched.stopped, "settled", "ranked solver must settle cleanly with the preserved round budget");
    // Higher-rank tip wish (rank 1) must be met within tolerance.
    assert.ok(searched.state.misses[1]!.most <= 1, `tip wish miss=${searched.state.misses[1]!.most}`);
  });

  test("the ranks go on from the pose that met all but the weakest wishes", (): void => {
    const keys: readonly number[] = [40, -60, 50, -30];
    const rig: IAutoMovieRig = drawChain("arm", keys.map(() => ({ length: 0.4 })));
    // The keys put the tip at this place without a turn. It has to stand there turned by 24 degrees.
    const stated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [
        wishFrame({ id: "tip", rank: 10, of: onBody("arm", "tip"), hold: { y: 1.4287, z: 0.32031, turnX: 24 } }),
        ...keys.map((value, index) => ({
          ...goalOnValue({ id: `key-${index}`, at: { type: "instant", id: "start" }, body: "arm", of: `joint-${index + 1}`, axis: "turn", value, spread: 0 }),
          rank: 1000,
        })),
      ],
    });
    const base = askPose(stated);
    const near: IAutoMovieResolvedPose = {
      bodies: base.near.bodies.map((one) => ({ ...one, values: Float64Array.from(keys) })),
    };
    const problem = stateProblem({ ...base, near, rounds: 20 });
    const tip: number = problem.ranks.findIndex(({ phase }) => phase === 1);
    const { state, nearest } = tryDirect(problem, readState(problem, beginPose(problem), undefined, true), 20);
    assert.equal(state, null);
    assert.ok(nearest !== undefined && nearest.misses[tip]!.most <= 0.1, `the first try leaves ${nearest?.misses[tip]!.most}`);

    const searched = searchPose(problem);
    assert.ok(searched.state.misses[tip]!.most <= 0.1, `the tip misses by ${searched.state.misses[tip]!.most}`);
    assert.equal(searched.stopped, "settled", `after ${searched.rounds} rounds`);
    assert.ok(
      searched.state.misses[tip + 1]!.sum <= nearest.misses[tip + 1]!.sum * (1 + 1e-6),
      `the keys miss ${searched.state.misses[tip + 1]!.sum} after ${nearest.misses[tip + 1]!.sum}`,
    );
  });

  test("exits immediately at a stagnant unmet fixed point instead of spinning to the 12-round cap", (): void => {
    const rig: IAutoMovieRig = drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]);
    // Straight along +Y targeting unreachable y = 3: Jacobian along Y is identically zero at [0, 0],
    // so step is 0 while within is false; tryDirect must exit on round 1 rather than spinning 12 rounds.
    const stated = stateBodies({
      bodies: [{ rig, fixed: true }],
      statements: [
        wishFrame({
          id: "far",
          of: { type: "body", body: "arm", frame: "tip" },
          hold: { y: 3, z: 0 },
        }),
      ],
    });
    const problem = stateProblem({ ...askPose(stated), rounds: 20 });
    const begun = readState(problem, beginPose(problem), undefined, true);
    const direct = tryDirect(problem, begun, 20);
    assert.equal(direct.state, null);
    assert.equal(
      direct.rounds,
      1,
      `stagnant zero-step unmet fixed point must exit on round 1, got ${direct.rounds}`,
    );
  });
});
