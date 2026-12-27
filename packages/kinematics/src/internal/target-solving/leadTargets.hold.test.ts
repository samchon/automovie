import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IMovement } from "../leg-solving/IMovement";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import type { IReplay } from "../span-recalling/IReplay";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { wishFrame } from "../test/wishFrame";
import { leadTargets } from "./leadTargets";
import { recallPoses } from "./recallPoses";

test("a tip following a prescribed stroke cannot move either side of the driven keys", () => {
  const times = [0.2875, 0.3, 0.55, 0.5625];
  const tip = onBody("follower", "tip");
  const bodies = ["drive", "follower"].map((id) => placeBody(id, drawChain(id, [{
    length: 0, motion: { type: "axes", axes: [{
      id: "down", motion: "slide", direction: { x: 0, y: -1, z: 0 }, range: { least: 0, most: 0.01 }, rest: 0,
    }] },
  }]), {}, true));
  withTimed({
    ...TRIAL_SETTING, id: "stroke", bodies, end: atMoment("end"),
    tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    statements: [
      momentAt("start", 0), momentAt("end", 1),
      ...times.map((time, i) => momentAt("press" + i, time)),
      {
        type: "base", id: "stroke", body: "drive", pace: { type: "keyed" }, correction: { by: [] },
        during: spanOf(atMoment("start"), atMoment("end")),
        keys: [0, 0.01, 0.01, 0].map((value, i) => ({
          at: atMoment("press" + i), values: [{ of: "joint-1", value, rate: 0 }],
        })),
      },
      wishFrame({
        id: "hold", of: tip, around: onBody("drive", "tip"), rank: 10,
        when: spanOf(atMoment("press0"), atMoment("press3")), hold: { y: 0 },
      }),
      ...[1, 2].map((i) => goalOnPlace("down" + i, atMoment("press" + i), tip, { x: 0, y: -0.01, z: 0 })),
    ],
  }, (timed) => {
    let movement: IMovement = { ...acceptStaged(layBase(timed)), corrections: [], led: [], masses: [] };
    const check = () => {
      for (const second of [...times, 0.45]) for (const side of ["left", "right"] as const) {
        const { bodies: [drive] } = acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side,
        }));
        near(drive!.values[0]!, second >= 0.3 && second <= 0.55 ? 0.01 : 0, 1e-12, `${side} of ${second} s`);
      }
    };
    check();
    const seen = new Set<number>();
    for (const step of timed.steps.keys()) {
      const led = leadTargets(timed, acceptStaged(firstWay(timed, movement, step)), step);
      for (const target of led.targets) {
        assert.ok(target.open.every(({ body }) => body !== 0));
        if (target.open.some(({ body }) => body === 1)) seen.add(target.second);
      }
      movement = led.movement;
    }
    assert.ok(seen.has(0.3) && seen.has(0.55));
    check();
  });
});

test("both ends of a hold on what stands still ask for one pose", (): void => {
  // The bar of 1 m turns about X, so at 30 degrees its tip is 0.5 m below the hinge.
  const { aim } = goalOnPlace("", atMoment("middle"), onBody("bar", "tip"), { x: 0, y: -0.5, z: 0.8660254037844386 });
  withTimed({
    ...TRIAL_SETTING, id: "holds", end: atMoment("end"),
    bodies: [placeBody("bar", createReachRig("bar", ["x"], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("middle", 1), momentAt("late", 2), momentAt("end", 3),
      { type: "goal", id: "held", when: spanOf(atMoment("middle"), atMoment("late")), by: [{ body: "bar", of: "h0" }], aim },
    ],
  }, (timed): void => {
    const first: IMovement = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
    const { targets } = leadTargets(timed, first, 0);
    assert.deepEqual(targets.map(({ second }) => second), [1, 2]);
    assert.deepEqual(targets[1]!.near.bodies, targets[0]!.near.bodies);
    for (const { knot } of targets) near(knot.pose.bodies[0]!.values[0]!, 30, TRIAL_SETTING.tolerance.angle, "the bar");

    const run = (record: boolean, before?: IReplay.IHistory) => {
      const replay: IReplay = { now: { targets: [], spans: [], folds: [] }, ...(before ? { before } : {}) };
      let calls = 0;
      const passes: typeof timed.passes = {
        ...timed.passes,
        solvePose: (unit, props) => {
          ++calls;
          return timed.passes.solvePose(unit, props);
        },
      };
      const result = leadTargets({
        ...timed, replay, passes: record ? { ...passes, ...recallPoses(passes, replay) } : passes,
      }, first, 0);
      // The closures belong to separate plays. Compare their entire domain.
      const read = ({ starts, ...target }: (typeof targets)[number]) => ({
        ...target,
        starts: timed.staging.bodies.map(({ rig }, body) =>
          [starts(body, "root"), ...rig.coordinates.map((_, axis) => starts(body, axis))]),
      });
      assert.deepEqual(result.targets.map(read), targets.map(read));
      return { calls, history: replay.now };
    };
    const cold = run(true);
    assert.ok(cold.calls > 0 && cold.history.targets.length === 2);
    const warm = run(true, cold.history);
    assert.ok(warm.calls < cold.calls);
    const disabled = run(false, cold.history);
    assert.equal(disabled.history.targets.length, 0);
    assert.equal(disabled.calls, cold.calls);
  });
});
