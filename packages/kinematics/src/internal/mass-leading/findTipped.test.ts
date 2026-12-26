import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking as Checking } from "../../services/AutoMovieKinematicsBaseChecking";
import { limitOf } from "../least-work/limitOf";
import type { ITimed } from "../leg-solving/ITimed";
import { partedLoad } from "../test/partedLoad";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { countRootReads } from "../test/trial/countRootReads";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import type { IMassAsked } from "./IMassAsked";
import { findTipped } from "./findTipped";

test("support corrections read root sections only for a jointed body that tips", (): void => {
  const rig: ITimed["staging"]["bodies"] = partedLoad().staging.bodies;
  const request: IMassAsked = { body: 0, interval: { start: 0, end: 1 }, isLed: false };
  const miss: Checking.IViolation = {
    of: limitOf("load", "base", "support", 0, "m"), statement: -1, bodies: Int32Array.of(0),
    interval: request.interval, worst: 0.5, remains: { value: -0.1, unit: "m" },
  };
  const other: Checking.IViolation = { ...miss, of: limitOf("load", "base", "clearance", 0, "m") };
  for (const [body, jointed] of [[rig[1]!, true], [rig[0]!, false]] as const) {
    const timed: ITimed = timeStaging({
      ...TRIAL_SETTING, id: "carry", end: atMoment("end"), bodies: [placeBody("load", body.rig.rig)],
      statements: [momentAt("start", 0), momentAt("end", 1)],
    });
    for (const violations of [[miss, other], [other], []]) {
      const checked: Checking.IChecked = {
        violations, holds: [], untested: [], spans: [], answers: { requirements: [], supports: [], clearances: [] },
      };
      const { value, reads, once }: ReturnType<typeof countRootReads<ReturnType<typeof findTipped>>> =
        countRootReads(timed, (input: ITimed): ReturnType<typeof findTipped> => findTipped(input, 0, checked, [request]));
      assert.deepEqual(value.violations, violations.includes(miss) ? [miss] : []);
      assert.deepEqual(value.asked, [request]);
      assert.ok(once > 0);
      assert.equal(reads, jointed && violations.includes(miss) ? once : 0);
    }
  }
});
