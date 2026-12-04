import assert from "node:assert/strict";
import { test } from "node:test";

import {
  motionVariationSource,
} from "../../../../../test/src/features/internal/motionVariationSource";
import { HUMAN_VARIATION_SPREADS } from "../../internal/seeded-variation/HUMAN_VARIATION_SPREADS";
import { humanVariationDrawScalar } from "./humanVariationDrawScalar";

test(
  "bounds the seeded displacement and returns zero when there is no room",
  () => {
    const spread = HUMAN_VARIATION_SPREADS.place;

    for (const bound of [0.005, 0.02, 1]) {
      let largest: number = 0;
      for (let i: number = 0; i < 100; i++)
        largest = Math.max(
          largest,
          Math.abs(
            humanVariationDrawScalar(
              motionVariationSource({ index: i }),
              "slot",
              "path",
              spread,
              1,
              bound,
            ),
          ),
        );
      assert.ok(
        largest <= bound + 1e-12,
        `an offset bounded by ${bound} reaches ${largest.toFixed(5)}`,
      );
    }
    assert.ok(
      humanVariationDrawScalar(motionVariationSource(), "slot", "path", spread, 1, 0) === 0,
      "no room gives no offset",
    );
  },
);
