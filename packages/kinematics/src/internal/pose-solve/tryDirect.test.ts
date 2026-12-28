import type { IAutoMovieResolvedPose, IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { shareReach } from "../test/shareReach";
import { stateBodies } from "../test/stateBodies";
import { goalOnValue } from "../test/trial/goalOnValue";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { beginPose } from "./beginPose";
import { readState } from "./readState";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";
import { tryDirect } from "./tryDirect";

test("the steps to a pose far from its begin fall by squares and do not swing about it", (): void => {
  // Two bars that rise by 55 degrees and fold back by 110 reach 0.52 m ahead of the shoulder, and 0.85 m is wanted.
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{
      rig: drawChain("arm", [{ length: 0.45 }, { length: 0.45, freedom: { range: { least: 5, most: 160 }, rest: 80 } }]), fixed: true,
      values: [{ of: "joint-1", value: 35 }, { of: "joint-2", value: 110 }],
    }],
    statements: [wishFrame({ id: "ahead", of: onBody("arm", "tip"), hold: { z: 0.85 } })],
  });
  const problem = stateProblem(askPose(stated, { rounds: 20 }));
  const { state, rounds } = tryDirect(problem, readState(problem, beginPose(problem), undefined, true), 20);
  assert.ok(state !== null && rounds <= 8, `${rounds} rounds`);
  const [lift, bend] = state.pose.bodies[0]!.values;
  const nearest = shareReach(0.45, 0.85, 35, 110);
  assert.ok(Math.abs(lift! - nearest.lift) <= 0.1 && Math.abs(bend! - nearest.bend) <= 0.1, `${lift} and ${bend} for ${JSON.stringify(nearest)}`);
});

// The tip begins at a height of -0.61 m and 0.65 m ahead. The far place is reached in parts of the way and the near one at once.
test.each([
  ["near", -0.3, 1],
  ["lower", -0.9, 0.5],
  ["far", 0.3, 1.35],
] as const)("a search toward a %s place never loses with more rounds a pose that fewer rounds had met", (_, height, ahead): void => {
  // Four bars have two joints more than the place of their tip asks for, so what the tip leaves open is eased after it is met.
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{
      rig: drawChain("arm", [40, 80, -70, 60].map((rest) => ({ length: 0.4, freedom: { range: { least: -150, most: 150 }, rest } }))), fixed: true,
      values: [35, 110, -20, 75].map((value, index) => ({ of: `joint-${index + 1}`, value })),
    }],
    statements: [wishFrame({ id: "ahead", of: onBody("arm", "tip"), hold: { y: height, z: ahead } })],
  });
  const searched = Array.from({ length: 20 }, (_, index) =>
    searchPose(stateProblem(askPose(stated, { rounds: index + 1 }))));
  const told: string = searched.map(({ state, rounds, stopped }, index) =>
    `${index + 1}: ${stopped} after ${rounds}, misses ${Math.max(...state.misses.map(({ most }) => most)).toFixed(4)}, costs ${state.ease.cost.toFixed(6)}`).join("\n");
  const isMet = (index: number): boolean => searched[index]!.state.misses.every(({ most }) => most <= 0.1);
  const first: number = searched.findIndex((_, index) => isMet(index));
  assert.ok(first >= 0, told);
  assert.equal(searched[first]!.stopped, "rounds", `the pose is met before it is settled\n${told}`);
  assert.equal(searched.at(-1)!.stopped, "settled", told);
  for (const [index, { rounds, state }] of searched.entries()) {
    assert.ok(rounds <= index + 1, told);
    if (index <= first) continue;
    assert.ok(isMet(index), `${index + 1} rounds lose the pose\n${told}`);
    assert.ok(state.ease.cost <= searched[index - 1]!.state.ease.cost * (1 + 1e-3), `${index + 1} rounds depart further\n${told}`);
  }
});

test("a chain that is a hair too short ends at its full length and does not swing about it", (): void => {
  // The place lies 0.3 mm beyond the 0.9 m of both bars, so within the 1 mm that are allowed.
  const [ahead, height]: readonly [number, number] = [0.54018, 0.72024];
  const stated: stateBodies.IStated = stateBodies({
    bodies: [{
      rig: drawChain("arm", [{ length: 0.45 }, { length: 0.45 }]), fixed: true,
      values: [{ of: "joint-1", value: 20 }, { of: "joint-2", value: 30 }],
    }],
    statements: [wishFrame({ id: "beyond", of: onBody("arm", "tip"), hold: { y: height, z: ahead } })],
  });
  const problem = stateProblem(askPose(stated, { rounds: 20 }));
  const { state, rounds } = tryDirect(problem, readState(problem, beginPose(problem), undefined, true), 20);
  assert.ok(state !== null, `${rounds} rounds`);
  const [lift, bend] = state.pose.bodies[0]!.values;
  assert.ok(Math.abs(bend!) <= 0.1, `bent by ${bend}`);
  assert.ok(Math.abs(lift! - 36.8699) <= 0.1, `lifted by ${lift}`);
});

test("a bar that is a hair too short for a weak wish keeps its stronger contact and the key of the thing it touches", (): void => {
  const stated: stateBodies.IStated = stateBodies({
    bodies: [
      { rig: drawChain("bar", [{ length: 0.07 }]) },
      {
        rig: drawChain("key", [{ length: 0, motion: { type: "axes", axes: [{ id: "turn", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: -0.1, most: 0.1 }, rest: 0 }] } }]), fixed: true,
        place: { position: { x: 0, y: 0.07, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }, values: [{ of: "joint-1", value: 0.01 }],
      },
    ],
    statements: [
      { ...goalOnValue({ id: "dips", at: { type: "instant", id: "start" }, body: "key", of: "joint-1", axis: "turn", value: 0.01, spread: 0 }), rank: 0 },
      wishFrame({ id: "touches", rank: 10, around: onBody("key", "tip"), of: onBody("bar", "tip"), hold: { x: 0, y: 0, z: 0 } }),
      wishFrame({ id: "stands", rank: 1000, of: onBody("bar"), hold: { x: 0, y: 0, z: 0, turnX: 0, turnY: 0, turnZ: 0 } }),
    ],
  });
  // Nobody states anything of the bar. Its tip has to go 0.01 m aside, so its foot comes 0.711 mm nearer to the key.
  const { state, stopped, rounds } = searchPose(stateProblem(askPose(stated, { habits: Int32Array.of(0, 1, 2, 3, 4, 5, 6), rounds: 20 })));
  const [bar, key] = state.pose.bodies as [IAutoMovieResolvedPose.IBody, IAutoMovieResolvedPose.IBody];
  const told: string = `${stopped} after ${rounds} rounds, bar at ${JSON.stringify(bar)}, key at ${key.values[0]}`;
  assert.ok(Math.abs(key.values[0]! - 0.01) <= 1e-12, told);
  assert.ok(state.misses[2]!.most <= 0.1, `the contact misses ${state.misses[2]!.most}, ${told}`);
  const { y, z } = bar.root.position;
  assert.ok(Math.abs(Math.sqrt(y * y + z * z) - (Math.sqrt(0.07 * 0.07 + 0.01 * 0.01) - 0.07)) <= 1e-5, told);
});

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
