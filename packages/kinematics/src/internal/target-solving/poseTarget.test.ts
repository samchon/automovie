import type { IAutoMovieDirections, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { playMovement } from "../leg-solving/playMovement";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { poseTarget } from "./poseTarget";

const OPEN = { type: "open" } as const;

test("a held chain keeps its stated opening and a posture at the opposite end", (): void => {
  for (const axis of ["x", "y"] as const) {
    const hold: IAutoMovieDirections = {
      x: OPEN, y: OPEN, z: OPEN, turnX: OPEN, turnY: OPEN, turnZ: OPEN,
      [axis]: { type: "held", value: 0 },
    };
    const aim = (name: string, value: number) => goalOnValue({
      id: name + "Aim", at: atMoment(name), body: "arm", of: "h0", axis: "turn", value, spread: 0,
    });
    const inspect = (
      second: number,
      extra: readonly IAutoMovieStagingStatement[] = [],
      until: string = "late",
      rest: number = 0,
      opening: number = 30,
    ) => {
      const timed = timeStaging({
        ...TRIAL_SETTING, id: "transfer", end: atMoment("end"),
        bodies: [placeBody("arm", createReachRig("arm", [axis, axis], 1, rest),
          { values: [{ of: "h0", axis: "turn", value: opening }] }, true)],
        statements: [
          momentAt("begin", 0), momentAt("middle", 0.5), momentAt("late", 1), momentAt("end", 2),
          {
            type: "relation", id: "stay", during: spanOf(atMoment("begin"), atMoment(until)),
            a: TRIAL_WORLD, b: onBody("arm", "tip"), meet: "frames", hold,
          },
          ...extra,
        ],
      });
      const first = acceptStaged(playMovement(timed, {
        ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
      }));
      const relation = timed.staging.statements.findIndex(({ statement }) => statement.id === "stay");
      const open = [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }];
      let calls: number = 0;
      const target = acceptStaged(poseTarget(
        {
          ...timed,
          passes: {
            ...timed.passes,
            solvePose: (unit, request) => {
              ++calls;
              return timed.passes.solvePose(unit, request);
            },
          },
        },
        first, { second, statements: [relation], open, roots: [] }, [], [], [],
      ));
      assert.ok(target);
      assert.equal(calls, 1, "no separate solve to obtain the endpoint preference");
      if (second === 0 && extra.length === 0)
        near(target.knot.pose.bodies[0]!.values[0]!, opening, TRIAL_SETTING.tolerance.angle, "solved opening");
      return target.near.bodies[0]!.values[0]!;
    };
    near(inspect(0), 30, TRIAL_SETTING.tolerance.angle, "authored opening");
    near(inspect(0, [aim("late", -20)]), 30, TRIAL_SETTING.tolerance.angle, "opening before a later wish");
    near(inspect(0.5, [aim("late", -20)]), -20, TRIAL_SETTING.tolerance.angle, "hold's closing posture");
    near(inspect(0.5, [aim("begin", -45)]), -45, TRIAL_SETTING.tolerance.angle, "hold's opening posture");
    near(inspect(0.5, [aim("middle", 18), aim("late", -20)]), 18, TRIAL_SETTING.tolerance.angle, "current wish");
    const base = baseOf("pose", "arm", spanOf(atMoment("begin")), [
      { at: atMoment("begin"), values: [{ of: "h0", axis: "turn", value: 15 }] },
    ]);
    near(inspect(0.5, [base, aim("late", -20)]), 15, TRIAL_SETTING.tolerance.angle, "ongoing base");
    near(inspect(0.5, [aim("begin", 25), aim("late", -20)]), 0, TRIAL_SETTING.tolerance.angle, "conflicting ends");
    near(inspect(0.5, [aim("end", -30)]), 0, TRIAL_SETTING.tolerance.angle, "outside the hold");
    near(inspect(0, [], "end", 15, -20), -20, TRIAL_SETTING.tolerance.angle, "held until the end");
  }
});
