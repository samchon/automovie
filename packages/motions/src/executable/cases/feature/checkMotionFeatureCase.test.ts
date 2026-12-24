import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { motionSession } from "../../../internal/test/motions/humanPerformance";
import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { authoredMotionFeatureStage } from "./authoredMotionFeatureStage";
import { checkMotionFeatureCase } from "./checkMotionFeatureCase";
import { playMotionFeatureCase } from "./playMotionFeatureCase";
import { readMotionFeatureInstant } from "./readMotionFeatureInstant";
import { listMotionFeatureFamilies } from "./listMotionFeatureFamilies";

/** This run's part of the list, as `<index>/<count>` from 0; all when absent. */
const [shard, shards]: number[] = (process.env.MOTION_CASE_SHARD ?? "0/1")
  .split("/")
  .map(Number);

describe("motion feature cases", async () => {
  const sessionForCase = motionSession.file();
  const families = await listMotionFeatureFamilies(authoredMotionFeatureStage());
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

  test("a case that asks only for the times of its events fails", () => {
    const [shown] = features.filter(({ promises }) => promises.some(({ type }) => type === "order"));
    const { verdicts } = checkMotionFeatureCase(sessionForCase(), {
      ...shown!, promises: shown!.promises.filter(({ type }) => type === "order"),
    });
    assert.deepEqual(verdicts?.map(({ name, passed }) => [name, passed]), [["planned", false]]);
    assert.match(verdicts![0]!.detail, /besides the times of its events/);
  });

  test("independent pass and dribble declarations remain discoverable", () => {
    for (const name of ["throw-pass", "court-dribble"])
      assert.ok(features.find((row) => row.name === name)?.composition, name);
  });

  test("have names of their own", () => {
    const names: string[] = features.map(({ name }): string => name);
    assert.deepEqual(
      names.filter((name, i): boolean => names.indexOf(name) !== i),
      [],
    );
    assert.ok(shard! >= 0 && shard! < shards!, `${shard}/${shards}`);
  });

  // A cued look waits the reaction of the cue's sense, so under the same seeds
  // the sense alone must change when the eyes arrive, and the same seed and sense
  // must give the same instant every time. The direction of the change is the
  // seeded draws', not a promise. Each seed is a case of its own.
  const plays: [name: string, play: () => void][] = Array.from({ length: 8 }, (_, i) => {
    const seed: string = `cue-sense-${i}`;
    return [`gaze-${seed}-changes-the-reaction-and-is-deterministic`, (): void => {
      function gazeOn(cue: string): number | string {
        const feature: IMotionFeatureCase = features.find(
          ({ name }): boolean => name === `gaze-look-cued-${cue}`,
        )!;
        const compiler = sessionForCase();
        const played = playMotionFeatureCase(compiler, { ...feature, seed });
        return played.success
          ? readMotionFeatureInstant(played.value, "gazeOn")
          : JSON.stringify(played.errors);
      }
      const seen: number | string = gazeOn("seen");
      const heard: number | string = gazeOn("signal");
      assert.deepEqual([seen, heard].filter((time) => typeof time === "string"), []);
      assert.deepEqual([gazeOn("seen"), gazeOn("signal")], [seen, heard]);
      assert.notEqual(seen, heard);
    }];
  });

  for (const feature of features)
    plays.push([feature.name, (): void => {
      const compiler = sessionForCase();
      const capture: IMotionCaptureCase = checkMotionFeatureCase(compiler, feature);
      assert.deepEqual(
        [
          ...(capture.diagnostics ?? [])
            .filter(({ severity }): boolean => severity === "error")
            .map((error): string => `${"axis" in error ? error.axis : error.path}: ${error.reason}`),
          ...(capture.verdicts ?? [])
            .filter(({ passed }): boolean => !passed)
            .map((verdict): string => `${verdict.name}: ${verdict.detail}`),
        ],
        [],
      );
    }]);

  for (const [index, [name, play]] of plays.entries())
    if (index % shards! === shard) test(name, play);
});
