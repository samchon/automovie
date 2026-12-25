import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { auditStagings } from "../internal/audit/auditStagings";
import { atMoment } from "../internal/test/trial/atMoment";
import { createBlockRig } from "../internal/test/trial/createBlockRig";
import { createTrialReader } from "../internal/test/trial/createTrialReader";
import { meetAt } from "../internal/test/trial/meetAt";
import { momentAt } from "../internal/test/trial/momentAt";
import { onBody } from "../internal/test/trial/onBody";
import { placeBody } from "../internal/test/trial/placeBody";
import { placeStand } from "../internal/test/trial/placeStand";
import { spanOf } from "../internal/test/trial/spanOf";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../internal/test/trial/TRIAL_SETTING";
import { turnBy } from "../internal/test/trial/turnBy";

/**
 * A stiff plank on a stand of 0.1 m, borne at a patch of that size. Its middle lies beside the
 * middle of the patch by `out` metres. Nothing asks for its balance.
 */
const plank = (out: number): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: `plank-${out}`, end: atMoment("end"),
  bodies: [
    placeStand("stand", { x: 0, y: 1, z: 0 }, { x: 0.05, z: 0.05 }),
    placeBody("plank", createBlockRig({
      id: "plank", half: { x: 0.3, y: 0.02, z: 0.05 }, mass: 3,
      sites: [{ id: "under", frame: { position: { x: -out, y: -0.02, z: 0 }, rotation: turnBy("z", 180) }, patch: { x: 0.05, z: 0.05 } }],
    }), { in: onBody("stand", "top"), place: { position: { x: out, y: 0.02, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
  ],
  statements: [
    momentAt("begin", 0), momentAt("end", 1),
    meetAt("lies", spanOf(atMoment("begin")), onBody("stand", "top"), onBody("plank", "under")),
  ],
});

describe("A body whose contacts do not bear it", (): void => {
  test("is told in the report by how much and fails the audit, though nobody asks and it has no joint", (): void => {
    for (const [out, isBorne] of [[0, true], [0.03, true], [0.15, false], [0.25, false]] as const) {
      const { compiled } = createTrialReader(plank(out));
      const { limits, statements } = compiled.report;
      const missed = limits.filter(({ limit }) => limit.field === "support");
      assert.equal(missed.length, isBorne ? 0 : 1, `${out} m`);
      const { state, items } = auditStagings([{ success: true, value: compiled }]);
      assert.equal(state, isBorne ? "passed" : "failed", `${out} m`);
      // What is stated of it holds all the same, so it is played where it was put.
      assert.ok(statements.every(({ answers }) => answers.every(({ outcome }) => outcome.type === "met")));
      if (isBorne) continue;
      const [{ limit, answer }] = missed as [(typeof missed)[number]];
      assert.equal(limit.body, "plank");
      assert.deepEqual(answer.interval, compiled.motion.interval);
      assert.ok(answer.outcome.type === "nearest" && answer.outcome.remains.unit === "m");
      // The weight acts beyond the edge of the patch by what is missing.
      assert.ok(Math.abs(answer.outcome.remains.value + (out - 0.05)) <= TRIAL_SETTING.tolerance.distance);
      assert.deepEqual(items.filter((item) => item.state === "failed").map(({ judged }) => judged.type), ["limit"]);
    }
  });
});
