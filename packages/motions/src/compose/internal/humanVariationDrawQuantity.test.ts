import assert from "node:assert/strict";
import { test } from "node:test";

import {
  motionVariationSource,
} from "../../../../../test/src/features/internal/motionVariationSource";
import { HUMAN_VARIATION_SPREADS } from "../../internal/seeded-variation/HUMAN_VARIATION_SPREADS";
import { humanVariationDrawQuantity } from "./humanVariationDrawQuantity";

test(
  "keeps the spread between its allowed ends and narrows it with skill",
  () => {
    const spread = HUMAN_VARIATION_SPREADS.place;
    const novice: number = humanVariationDrawQuantity(
      motionVariationSource({ skill: 0 }),
      "path",
      spread,
    );
    const elite: number = humanVariationDrawQuantity(
      motionVariationSource({ skill: 1 }),
      "path",
      spread,
    );
    assert.ok(
      novice <= spread[0] + 1e-12 &&
      elite >= spread[1] - 1e-12 &&
      elite <= novice,
      `the spread lies between its ends and narrows with skill (${novice.toFixed(4)} to ${elite.toFixed(4)})`,
    );
  },
);
