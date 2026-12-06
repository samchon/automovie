import assert from "node:assert/strict";
import { test } from "node:test";

import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import {
  throwsError,
} from "../../../../../tooling/test-runner/src/support/throwsError";
import { humanTimingSeconds } from "../human-reaction/balance/humanTimingSeconds";

test(
  "uses authored time for each span and refuses invalid timing inputs",
  () => {
    const aimed: number = -0.30607 + 0.29727 * Math.log10(200) + 0.65 * 0.05;
    assert.ok(
      nclose(
        humanTimingSeconds({ type: "pause", pause: "beat" }),
        0.4,
        1e-12,
      ) &&
      nclose(
        humanTimingSeconds({
          type: "scaledPause",
          pause: "beat",
          scale: 1.25,
        }),
        0.5,
        1e-12,
      ) &&
      nclose(
        humanTimingSeconds({ type: "travel", distance: 0.4 }),
        0.45,
        1e-12,
      ) &&
      nclose(
        humanTimingSeconds({
          type: "travel",
          distance: 0.2,
          width: 0.05,
        }),
        aimed,
        1e-12,
      ) &&
      nclose(
        humanTimingSeconds({
          type: "seconds",
          seconds: 0.75,
          source: "score",
        }),
        0.75,
        1e-12,
      ),
      "each span follows its authored time",
    );

    assert.ok(
      nclose(humanTimingSeconds({ distance: 0.4 }), 0.45, 1e-12) &&
      nclose(humanTimingSeconds({ pause: "beat", scale: 1.25 }), 0.5, 1e-12) &&
      nclose(humanTimingSeconds({ distance: 0.2, width: 0.05 }), aimed, 1e-12) &&
      nclose(humanTimingSeconds({ seconds: 0.75, source: "score" }), 0.75, 1e-12) &&
      nclose(humanTimingSeconds("beat"), 0.4, 1e-12),
      "saved forms preserve their timing",
    );
    assert.ok(
      throwsError(() =>
        humanTimingSeconds({ pause: "beat", scale: 1.6 }),
      ) &&
      throwsError(
        () =>
          humanTimingSeconds({
            type: "seconds",
            seconds: 0.75,
            source: " ",
          }),
        "state their source",
      ),
      "bad domain values refuse",
    );
  },
);
