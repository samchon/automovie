import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { checkMotionFeatureCase } from "./checkMotionFeatureCase";
import { listMotionFeatureFamilies } from "./listMotionFeatureCases";

/** This run's part of the list, as `<index>/<count>` from 0; all when absent. */
const [shard, shards]: number[] = (process.env.MOTION_CASE_SHARD ?? "0/1")
  .split("/")
  .map(Number);

describe("motion feature cases", () => {
  const families = listMotionFeatureFamilies();
  const features: readonly IMotionFeatureCase[] = families.flatMap(
    ({ cases }) => cases,
  );

  // One test per family that could not state its cases, so it fails by its own
  // name and its model's reason while the other families run.
  for (const { family, failure } of families)
    if (failure !== undefined)
      test(`${family}-cases-cannot-be-listed`, () => {
        throw failure;
      });

  test("have names of their own", () => {
    const names: string[] = features.map(({ name }): string => name);
    assert.deepEqual(
      names.filter((name, i): boolean => names.indexOf(name) !== i),
      [],
    );
    assert.ok(shard! >= 0 && shard! < shards!, `${shard}/${shards}`);
  });

  for (const [index, feature] of features.entries())
    if (index % shards! === shard)
      test(feature.name, () => {
        const capture: IMotionCaptureCase = checkMotionFeatureCase(feature);
        assert.deepEqual(
          [
            ...(capture.diagnostics ?? [])
              .filter(({ severity }): boolean => severity === "error")
              .map((error): string => `${error.axis}: ${error.reason}`),
            ...(capture.verdicts ?? [])
              .filter(({ passed }): boolean => !passed)
              .map((verdict): string => `${verdict.name}: ${verdict.detail}`),
          ],
          [],
        );
      });
});
