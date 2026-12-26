import type { IAutoMovieResolvedReads, IAutoMovieResolvedStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { liftStage } from "../test/trial/liftStage";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { appendReads } from "./appendReads";
import { findReads } from "./findReads";

test("statements laid behind others are listed as if all were read at once", (): void => {
  const plain = liftStage({ way: 0, clear: 0, lands: false });
  const contact = (id: string) => meetAt(id, spanOf(atMoment("lands"), atMoment("end")), {
    type: "offset", from: onBody("ground", "floor"), by: TRIAL_ORIGIN,
  }, onBody("gantry", "face"));
  withTimed({ ...plain, statements: [...plain.statements, contact("one more"), contact("another")] }, ({ staging }): void => {
    const whole: IAutoMovieResolvedReads = findReads(staging);
    for (const added of [0, 1, 2]) {
      const first: IAutoMovieResolvedStaging = { ...staging, statements: staging.statements.slice(0, staging.statements.length - added) };
      const known: IAutoMovieResolvedReads = findReads(first);
      assert.ok(added === 0 || JSON.stringify(known.bodies) !== JSON.stringify(whole.bodies));
      assert.deepEqual(appendReads(staging, known), whole);
    }
  });
});
