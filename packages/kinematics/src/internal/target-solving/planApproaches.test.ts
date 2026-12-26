import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import type { IPasses } from "../leg-solving/IPasses";
import { firstWay } from "../leg-solving/firstWay";
import { layBase } from "../root-carrying/layBase";
import { rootSections } from "../root-carrying/rootSections";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { leadTargets } from "./leadTargets";

test("a free root reaches its stated attitudes at release and catch of an articulated end", (): void => {
  const floor = onBody("ground", "floor");
  const tip = onBody("arm", "tip");
  const free = { type: "open" as const };
  const attitude = (id: string, from: string, at: string, value: number) => ({
    type: "goal" as const, id, when: { type: "moment" as const, at: atMoment(at) },
    approach: { from: atMoment(from) },
    aim: {
      type: "frame" as const, in: floor, frame: onBody("arm"),
      hold: { x: free, y: free, z: free, turnX: { type: "held" as const, value }, turnY: free, turnZ: free },
    },
  });
  withTimed({
    ...TRIAL_SETTING, id: "release", end: atMoment("end"),
    bodies: [placeGround(), placeBody("arm", createReachRig("arm", ["x"], 1, 0))],
    statements: [
      momentAt("start", 0), momentAt("off", 1), momentAt("on", 2), momentAt("end", 3),
      meetAt("first", spanOf(atMoment("start"), atMoment("off")), floor, tip),
      meetAt("last", spanOf(atMoment("on")), floor, tip),
      attitude("release", "start", "off", 10), attitude("catch", "off", "on", -10),
    ],
  }, (timed) => {
    const step = timed.steps.findIndex(({ stretches }) => stretches.some(({ body }) => body === 1));
    const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, step));
    const { targets, plans } = leadTargets(timed, first, step);
    const open = rootSections(timed, true).filter(({ body }) => body === 1);
    assert.deepEqual(open.map(({ by, interval }) => [by, interval.start, interval.end]), [
      ["rest", 0, 1], ["rest", 1, 2], ["rest", 2, 3],
    ]);
    const meetings = plans.filter(({ body, freedom }) => body === 1 && freedom === "root")
      .flatMap(({ meets }) => meets.map(({ time, target }) => [time.begin, targets[target]!.second]));
    assert.deepEqual(meetings, [[0, 1], [1, 2]]);
  });
});

test("an explicit approach times a free base coordinate only up to the wish", (): void => {
  const coordinate = { body: "arm", of: "h0", axis: "turn" };
  const key = (at: string, value: number) => ({
    at: atMoment(at), values: [{ of: "h0", axis: "turn", value, rate: 0 }],
  });
  for (const mode of ["plain", "timed", "kept"]) {
    withTimed({
      ...TRIAL_SETTING, id: "timed-arm", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("reach", 1), momentAt("end", 2),
        {
          ...baseOf("bend", "arm", spanOf(atMoment("begin")), [key("begin", 0), key("reach", 60), key("end", 0)]),
          ...(mode === "kept" ? { correction: { by: [] } } : {}),
        },
        {
          ...goalOnValue({ id: "reachGoal", at: atMoment("reach"), ...coordinate, value: 60, spread: 0 }),
          ...(mode === "plain" ? {} : { approach: { from: atMoment("begin"), own: [{ coordinate, later: 0.25 }] } }),
        },
      ],
    }, (timed) => {
      const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
      const { plans, movement } = leadTargets(timed, first, 0);
      if (mode !== "timed") {
        assert.equal(plans.length, 0);
        return;
      }
      assert.equal(plans.length, 1);
      assert.equal(plans[0]!.meets[0]!.time.begin, 0.25);
      assert.equal(plans[0]!.until, 1);
      for (const [second, value] of [[0.25, 0], [1, 60], [2, 0]] as const) {
        const pose = acceptStaged(readPose({
          passes: timed.passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side: "left",
        }));
        near(pose.bodies[0]!.values[0]!, value, TRIAL_SETTING.tolerance.angle, `angle at ${second}`);
      }
    });
  }
});

test("only a new base of the approached coordinate can take it over by a ramp", (): void => {
  const coordinate = { body: "arm", of: "h0", axis: "turn" };
  const key = (at: string, value: number, of: string = "h0") => ({
    at: atMoment(at), values: [{ of, axis: "turn", value, rate: 0 }],
  });
  for (const mode of ["continuing", "new", "ramped", "unrelated"]) {
    const continues: boolean = mode === "continuing";
    const ramped: boolean = mode === "ramped";
    withTimed({
      ...TRIAL_SETTING, id: "return-to-base", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["x", "y"], 1, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("reach", 1), momentAt("end", 2),
        baseOf("bend", "arm", spanOf(atMoment(continues ? "begin" : "reach")), [
          ...(continues ? [key("begin", 0)] : []), key("reach", 60), key("end", 0),
        ], { ramp: ramped ? 0.25 : 0 }),
        ...(mode === "unrelated" ? [
          baseOf("turn", "arm", spanOf(atMoment("reach")), [
            key("reach", 0, "h1"), key("end", 5, "h1"),
          ], { ramp: 0.25 }),
        ] : []),
        {
          ...goalOnValue({ id: "reachGoal", at: atMoment("reach"), ...coordinate, value: 40, spread: 0 }),
          approach: { from: atMoment("begin"), own: [{ coordinate, later: 0.25 }] },
        },
      ],
    }, (timed) => {
      const first = acceptStaged(firstWay(timed, { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] }, 0));
      const findings: IPasses.IFinding[] = [];
      const passes: IPasses = { ...timed.passes, tell: (finding) => findings.push(finding) };
      const { movement } = leadTargets({ ...timed, passes }, first, 0);
      assert.equal(findings.length, continues || ramped ? 0 : 1, mode);
      if (findings.length > 0) assert.match(findings[0]!.reason, /h0\.turn.*40 at 1 s.*60/);
      const at = (second: number, side: "left" | "right") => acceptStaged(readPose({
        passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side,
      })).bodies[0]!;
      for (const side of ["left", "right"] as const) {
        const pose = at(1, side);
        near(pose.values[0]!, 40, 1e-9, `${mode} value on the ${side}`);
        near(pose.rates![0]!, 0, 1e-9, `${mode} rate on the ${side}`);
      }
      // Halfway back, half the correction remains unless its own ramp has ended.
      near(at(1.5, "right").values[0]!, ramped ? 30 : 20, 1e-9, mode);
      near(at(2, "left").values[0]!, 0, 1e-9, mode);
    });
  }
});
