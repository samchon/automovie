import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import { checkMotionFeatureCase } from "./checkMotionFeatureCase";
import { playMotionFeatureCase } from "./playMotionFeatureCase";
import { readMotionFeatureInstant } from "./readMotionFeatureInstant";
import { listMotionFeatureFamilies } from "./listMotionFeatureFamilies";

/** This run's part of the list, as `<index>/<count>` from 0; all when absent. */
const [shard, shards]: number[] = (process.env.MOTION_CASE_SHARD ?? "0/1")
  .split("/")
  .map(Number);

describe("motion feature cases", async () => {
  const families = await listMotionFeatureFamilies();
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

  test("missing chest-pass staging keeps independent pass and dribble declarations visible", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const name of ["catch-one-hand", "catch-two-palms", "throw-catch-paired"]) {
        const feature = features.find((row) => row.name === name);
        assert.ok(feature, name);
        const capture = checkMotionFeatureCase(compiler, feature);
        assert.equal(capture.verdicts?.[0]?.name, "missing authored input");
        assert.equal(capture.verdicts?.[0]?.passed, false);
        assert.match(capture.verdicts![0]!.detail, /palm marks/);
      }
      for (const name of ["throw-pass", "court-dribble"])
        assert.ok(features.find((row) => row.name === name)?.composition, name);
    } finally {
      compiler.close();
    }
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
  // seeded draws', not a promise.
  test("gaze-cue-sense-changes-the-reaction-and-is-deterministic", () => {
    const cued = (cue: string): IMotionFeatureCase =>
      features.find(({ name }): boolean => name === `gaze-look-cued-${cue}`)!;
    function gazeOn(feature: IMotionFeatureCase, seed: string): number | string {
      const compiler = new AutoMovieCompiler();
      try {
        const played = playMotionFeatureCase(compiler, { ...feature, seed });
        return played.success
          ? readMotionFeatureInstant(played.value, "gazeOn")
          : JSON.stringify(played.errors);
      } finally {
        compiler.close();
      }
    }
    const seeds: string[] = Array.from({ length: 8 }, (_, i) => `cue-sense-${i}`);
    const seen: (number | string)[] = seeds.map((seed) => gazeOn(cued("seen"), seed));
    const heard: (number | string)[] = seeds.map((seed) => gazeOn(cued("signal"), seed));
    assert.deepEqual(
      [...seen, ...heard].filter((time) => typeof time === "string"),
      [],
    );
    assert.deepEqual(
      seeds.map((seed) => gazeOn(cued("seen"), seed)),
      seen,
    );
    assert.deepEqual(
      seeds.map((seed) => gazeOn(cued("signal"), seed)),
      heard,
    );
    assert.deepEqual(
      seeds.filter((_, i) => seen[i] === heard[i]),
      [],
    );
  });

  for (const [index, feature] of features.entries())
    if (index % shards! === shard)
      test(feature.name, () => {
        const compiler = new AutoMovieCompiler();
        try {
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
        } finally {
          compiler.close();
        }
      });
});
