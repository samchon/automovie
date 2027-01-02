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

describe("A body whose contacts are stated without balance demands", (): void => {
  test("meets its stated contact and passes the audit without implicit support checks", (): void => {
    for (const out of [0, 0.03, 0.15, 0.25] as const) {
      const reader = createTrialReader(plank(out));
      const { compiled } = reader;
      const { limits, statements } = compiled.report;
      const missed = limits.filter(({ limit }) => limit.field === "support");
      assert.equal(missed.length, 0, `${out} m`);
      const { state } = auditStagings([{ success: true, value: compiled }]);
      assert.equal(state, "passed", `${out} m`);
      // What is stated of it holds, so it is played where it was put without gravity/balance failure.
      assert.ok(statements.every(({ answers }) => answers.every(({ outcome }) => outcome.type === "met")));
      const pose = reader.frame("plank", null, 0.5).position;
      assert.ok(Math.abs(pose.x - out) <= TRIAL_SETTING.tolerance.distance, `${out} m x=${pose.x}`);
      assert.ok(Math.abs(pose.y - 1.02) <= TRIAL_SETTING.tolerance.distance, `${out} m y=${pose.y}`);
      assert.ok(Math.abs(pose.z) <= TRIAL_SETTING.tolerance.distance, `${out} m z=${pose.z}`);
    }
  });
});
