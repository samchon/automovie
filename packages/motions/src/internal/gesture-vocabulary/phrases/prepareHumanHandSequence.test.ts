import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionFeatureCase } from "../../../executable/cases/feature/IMotionFeatureCase";
import { listMotionFeatureCases } from "../../../executable/cases/feature/listMotionFeatureCases";
import { playMotionFeatureCase } from "../../../executable/cases/feature/playMotionFeatureCase";

/**
 * The hand that holds an inhaler presses it with its index finger: the press
 * is the holding hand's own use of its prop, so it keeps the hand's custody,
 * and the pressing digit stays clear of the digits that keep the grip.
 */
test("a digit pressing a held prop keeps its hand's custody and its digits clear", (): void => {
  const feature: IMotionFeatureCase | undefined = listMotionFeatureCases().find(
    ({ name }) => name === "household-use-inhaler",
  );
  assert.ok(feature !== undefined, "the inhaler case is listed");
  const played: ReturnType<typeof playMotionFeatureCase> = playMotionFeatureCase(feature);
  assert.ok(
    played.success,
    played.success
      ? undefined
      : JSON.stringify(
          played.errors.map(({ path, reason, value, location }) => ({
            path,
            reason,
            value,
            location,
          })),
        ),
  );
});
