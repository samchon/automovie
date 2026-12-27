import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { askPose } from "../test/askPose";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { turnBy } from "../test/trial/turnBy";
import { wishFrame } from "../test/wishFrame";
import { beginPose } from "./beginPose";
import { readState } from "./readState";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";
import { tryDirect } from "./tryDirect";

const half = { x: 0.1, y: 0.1, z: 0.1 };

function station(offset: number) {
  return createBlockRig({ id: "moving", mass: 2, half, sites: [{
    id: "corner", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -offset, z: 0 } },
  }] });
}

function linear(distance: number, offset: number, stated: boolean, measure: boolean) {
  const request = stateBodies({
    bodies: [{ rig: station(offset) }],
    statements: [measure ? {
      type: "goal", id: "reach", when: { type: "moment", at: atMoment("start") },
      aim: {
        type: "measure", measure: { type: "distance", from: TRIAL_WORLD, to: onBody("moving"), along: { x: 0, y: 0, z: 1 } },
        within: { least: distance, most: distance },
      },
    } : wishFrame({ id: "reach", of: onBody("moving"), hold: { z: distance } })],
  });
  return stateProblem(askPose(request, {
    rounds: 20, habits: stated ? new Int32Array() : Int32Array.of(0, 1, 2, 3, 4, 5),
  }));
}

describe("A projected translation and the local trust region", (): void => {
  test("a linear measure and a frame reach the same endpoint without exhausting their step budget", (): void => {
    const samples = [];
    for (const stated of [true, false]) for (const measure of [true, false]) {
      for (const offset of [0.1, 1]) for (const distance of [-2, -0.04, 0.04, 2]) {
        const problem = linear(distance, offset, stated, measure);
        const expected = { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: distance } };
        const pose = beginPose(problem);
        const truth = readState(problem, { bodies: [{ ...pose.bodies[0]!, root: expected }] });

        // Every direct trial and every ranked step reads the first shift limit.
        // The search must do only the work of a single successful direct trial.
        let reads: number = 0;
        const [first, ...rest] = problem.freedoms;
        const counted = {
          ...problem,
          freedoms: [{
            ...first!,
            get step(): number {
              ++reads;
              return first!.step;
            },
          }, ...rest],
        };
        const direct = tryDirect(counted, readState(problem, pose), problem.props.rounds);
        const directReads: number = reads;
        reads = 0;
        const posed = searchPose(counted);
        const solved = posed.state.pose.bodies[0]!.root;
        samples.push({
          stated, measure, offset, distance, trust: problem.freedoms[2]!.step, before: truth.misses.map(({ most }) => most),
          directZ: direct.state?.pose.bodies[0]!.root.position.z, directRounds: direct.rounds, directReads, reads,
          rounds: posed.rounds, z: solved.position.z, after: posed.state.misses.map(({ most }) => most),
        });
        assert.deepEqual(solved.rotation, expected.rotation);
        assert.deepEqual([solved.position.x, solved.position.y], [0, 0]);
        assert.deepEqual([...problem.findings, ...truth.findings, ...(direct.state?.findings ?? []), ...posed.state.findings], []);
      }
    }
    assert.equal(samples.length, 32);
    assert.ok(samples.every(({ before, after, rounds, distance, z, directZ, directRounds, directReads, reads }) =>
      before.length > 1 && before.every((m) => m <= 1) && after.every((m) => m <= 1) &&
      Math.abs(z - distance) <= 0.001 && rounds <= 20 && directZ === z && directRounds === rounds &&
      directReads > 0 && reads === directReads),
    JSON.stringify(samples));
  });

  test("a bounded projection uses the axes of a turned fixed frame", (): void => {
    const request = stateBodies({
      bodies: [
        { rig: station(0.1) },
        { rig: createBlockRig({ id: "base", mass: null, half, sites: [] }), fixed: true,
          place: { position: { x: 1, y: 0, z: 0 }, rotation: turnBy("y", 90) } },
      ],
      statements: [{
        type: "goal", id: "range", when: { type: "moment", at: atMoment("start") },
        aim: {
          type: "measure",
          measure: { type: "distance", from: onBody("base"), to: onBody("moving"), along: { x: 0, y: 0, z: 1 } },
          within: { least: 2, most: 3 },
        },
      }],
    });
    const problem = stateProblem(askPose(request, { rounds: 20 }));
    const direct = tryDirect(problem, readState(problem, beginPose(problem)), 20);
    assert.ok(direct.state !== null);
    const { x, y, z } = direct.state.pose.bodies[0]!.root.position;
    assert.ok(Math.abs(x - 3) <= 0.001 && Math.abs(y) <= 0.001 && Math.abs(z) <= 0.001);
    assert.ok(direct.state.misses.every(({ most }) => most <= 1));
    assert.deepEqual([...problem.findings, ...direct.state.findings], []);
  });

  test("a zero angular derivative cannot certify a length or moving axes", (): void => {
    const along = { x: 0, y: 1, z: 0 };
    for (const frames of [
      { from: TRIAL_WORLD, to: onBody("moving") },
      { from: onBody("moving"), to: TRIAL_WORLD, along },
    ]) {
      const request = stateBodies({
        bodies: [{ rig: station(0.1) }],
        statements: [{
          type: "goal", id: "reach", when: { type: "moment", at: atMoment("start") },
          aim: { type: "measure", measure: { type: "distance", ...frames }, within: { least: 2, most: 2 } },
        }],
      });
      const problem = stateProblem(askPose(request, { rounds: 20 }));
      const start = readState(problem, beginPose(problem));
      const { change } = start.rows[1]![0]!;
      assert.ok(change.subarray(0, 3).some((value) => value !== 0));
      assert.ok(change.subarray(3).every((value) => value === 0));
      assert.deepEqual(tryDirect(problem, start, 20), { state: null, rounds: 1 });
    }
  });

  test("a distant root cannot pass a support edge or outrun its carrier", (): void => {
    const block = linear(2, 0.1, true, false);
    const supported = stateProblem({
      ...block.props,
      masses: [{
        bodies: Int32Array.of(0), centre: [null, null, null], velocity: null,
        edges: [{ normal: { x: 0, y: 0, z: 1 }, most: 0.25 }], rank: 1,
      }],
    });
    const request = stateBodies({
      bodies: [{ rig: FOUR_LEGGED_RIG }],
      statements: [wishFrame({ id: "move", of: onBody(FOUR_LEGGED_RIG.id), hold: { z: 20 } })],
    });
    const limited = stateProblem(askPose({
      ...request, unknowns: [{ body: 0, root: true, coordinates: new Int32Array() }],
    }, { rounds: 20, reach: { from: request.pose, over: 0.05 } }));
    for (const problem of [supported, limited]) {
      const start = readState(problem, beginPose(problem));
      assert.deepEqual([...problem.findings, ...start.findings], []);
      assert.deepEqual(tryDirect(problem, start, 20), { state: null, rounds: 1 });
    }
  });

  test("a translation with clearance still respects the opposing face", (): void => {
    for (const sign of [-1, 1]) {
      const request = stateBodies({
        bodies: [
          { rig: station(0.1) },
          { rig: createBlockRig({ id: "stop", mass: null, half, sites: [] }), fixed: true,
            place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: sign * 0.5 } } },
        ],
        statements: [
          wishFrame({ id: "move", of: onBody("moving"), hold: { z: sign * 2 }, rank: 1000 }),
          {
            type: "goal", id: "touch", when: { type: "moment", at: atMoment("start") }, rank: 10,
            aim: { type: "measure", measure: { type: "clearance", a: { bodies: ["moving"] }, b: { bodies: ["stop"] } },
              within: { least: 0, most: 0 } },
          },
        ],
      });
      const { bodies, first } = AutoMovieKinematicsClearanceMeasuring.prepare({
        rigs: request.staging.bodies.map(({ rig }) => rig),
      }).value;
      const problem = stateProblem(askPose(request, {
        rounds: 20, solids: { bodies, first, slack: 0.0025, pairs: [{
          pair: { type: "apart", a: first[0]!, b: first[1]!, gap: 0 }, statement: request.numbers.get("touch")!, rank: 10,
        }] },
      }));
      const result = searchPose(problem);
      const current = readState(problem, result.state.pose);
      const z = current.pose.bodies[0]!.root.position.z;
      assert.ok(Math.abs(z - sign * 0.3) <= 0.001, JSON.stringify({ z, sign, misses: current.misses }));
      assert.ok(current.misses[1]!.most <= 1 && current.misses[2]!.most > 1);
    }
  });

  test("a site beside the origin comes as far as the origin does, and only a large turn is left to the ranks", (): void => {
    for (const distance of [-2, 2]) for (const turnX of [undefined, 30, 90]) {
      const request = stateBodies({
        bodies: [{ rig: station(0.1) }],
        statements: [wishFrame({ id: "tip", of: onBody("moving", "corner"), hold: { z: distance, ...(turnX === undefined ? {} : { turnX }) } })],
      });
      const problem = stateProblem(askPose(request, { rounds: 20 }));
      const started = readState(problem, beginPose(problem));
      const row = started.rows[1]![0]!;
      assert.ok(row.change[2] !== 0 && row.change[3] !== 0);
      const { state, rounds } = tryDirect(problem, started, 20);
      if (turnX === 90) {
        assert.deepEqual({ state, rounds }, { state: null, rounds: 1 });
        continue;
      }
      assert.ok(state !== null && rounds <= 5, `${distance} m and ${turnX} deg take ${rounds} rounds`);
      const { position: { z }, rotation: { w, x } } = state.pose.bodies[0]!.root;
      // The corner lies 0.1 m below the origin, so a turn about X lays it at -0.1 sin(turn) along Z.
      assert.ok(Math.abs(z - 0.1 * 2 * w * x - distance) <= 0.001);
      if (turnX !== undefined) assert.ok(Math.abs(Math.abs(x) - 0.258819) <= 1e-3);
    }
  });
});
