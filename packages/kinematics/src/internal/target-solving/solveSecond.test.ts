import type { AutoMovieCompilerSide } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { solveSecond } from "./solveSecond";

test("a held measure repeats one pose question until its input or bound changes", (): void => {
  const goal = goalOnValue({ id: "bend", at: atMoment("middle"), body: "arm", of: "h0", axis: "turn", value: 20, spread: 0 });
  assert.ok(goal.aim.type === "measure");
  const rising = { keys: [{ at: atMoment("middle"), value: 20 }, { at: atMoment("end"), value: 40 }] };
  for (const least of [20, rising]) {
    withTimed({
      ...TRIAL_SETTING, id: "hold", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("middle", 1), momentAt("end", 2),
        {
          ...goal, when: { type: "interval", from: atMoment("middle"), to: null },
          aim: { ...goal.aim, within: { least } },
        },
      ],
    }, (timed) => {
      const { pieces } = acceptStaged(layBase(timed));
      const requests: Parameters<typeof timed.passes.solvePose>[] = [];
      const solve = (second: number, angle: number) => acceptStaged(solveSecond({
        ...timed,
        passes: {
          ...timed.passes,
          solvePose: (...args) => {
            requests.push(args);
            return timed.passes.solvePose(...args);
          },
        },
      }, {
        unit: `hold/${second}`, second, pieces, solved: [], stated: () => true,
        open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        near: { bodies: [{
          body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(angle), rates: null, velocity: null,
        }] },
      }));
      const start = solve(1, 0);
      const end = solve(2, 0);
      const changed = solve(2, 60);
      assert.equal(requests.length, 3);
      assert.deepEqual([start.second, end.second], [1, 2]);
      assert.notDeepEqual(requests[1], requests[2]);
      assert.notDeepEqual(end.pose, changed.pose);
      if (typeof least === "number") {
        assert.deepEqual(requests[0], requests[1]);
        assert.deepEqual(start.pose, end.pose);
        assert.deepEqual(start.parts, end.parts);
      } else {
        assert.notDeepEqual(requests[0], requests[1]);
        assert.ok(start.pose.bodies[0]!.values[0]! < end.pose.bodies[0]!.values[0]!);
      }
    });
  }
});

test("a hinge at its stop can leave inward only on a one-sided solve", (): void => {
  withTimed({
    ...TRIAL_SETTING, id: "stop", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
    statements: ["begin", "middle", "end"].flatMap((id, second) => [
      momentAt(id, second),
      goalOnValue({ id: id + "Goal", at: atMoment(id), body: "arm", of: "h0", axis: "turn", value: 169, spread: 2 }),
    ]),
  }, (timed) => {
    const { pieces } = acceptStaged(layBase(timed));
    const rate = (second: number, rated?: AutoMovieCompilerSide): number =>
      acceptStaged(solveSecond(timed, {
        unit: "stop", second, pieces, solved: [], stated: () => true,
        ...(rated === undefined ? {} : { rated }),
        open: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        near: { bodies: [{
          body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(170), rates: Float64Array.of(-10),
          velocity: { linear: TRIAL_ORIGIN.position, angular: TRIAL_ORIGIN.position },
        }] },
      })).pose.bodies[0]!.rates![0]!;
    near(rate(0), -10, 1e-9, "begin");
    near(rate(1, "right"), -10, 1e-9, "one side");
    near(rate(1), 0, 1e-9, "common rate");
  });
});
