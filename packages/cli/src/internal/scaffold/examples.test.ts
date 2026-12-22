import { AutoMovieCompiler, AutoMoviePerformanceBuilder } from "@automovie/compiler";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
} from "@automovie/motions";
import assert from "node:assert/strict";
import { afterAll, beforeAll, describe, test } from "vitest";

import { adult } from "../../../scaffold/production/src/examples/adult";
import { dialogueShot } from "../../../scaffold/production/src/examples/dialogueShot";
import { findingReport } from "../../../scaffold/production/src/examples/findingReport";
import { livingBeat } from "../../../scaffold/production/src/examples/livingBeat";
import { mugBeat } from "../../../scaffold/production/src/examples/mugBeat";
import { socialDuet } from "../../../scaffold/production/src/examples/socialDuet";

/**
 * Every example a new production receives prepares through the installed
 * compiler and plays the acts it is there to show.
 */
describe("the examples of a new production", (): void => {
  let compiler: AutoMovieCompiler;
  beforeAll((): void => {
    compiler = new AutoMovieCompiler();
  });
  afterAll((): void => {
    compiler.close();
  });

  const performances: readonly {
    name: string;
    example: () => IAutoMovieMotionPerformance;
    acts: readonly string[];
  }[] = [
    {
      name: "livingBeat",
      example: livingBeat,
      acts: ["stand", "checkPhone", "surprise", "sigh"],
    },
    {
      name: "mugBeat",
      example: mugBeat,
      acts: ["trudge", "pickUp", "handToFace", "putDown"],
    },
    {
      name: "socialDuet",
      example: socialDuet,
      acts: ["walk", "hug", "whisper", "handHoldWalk"],
    },
  ];
  for (const { name, example, acts } of performances)
    test(`${name} prepares and plays its acts in order`, (): void => {
      const prepared = compiler.motion.author.prepare(example());
      if (!prepared.success) assert.fail(findingReport(prepared.errors).join("\n"));
      assert.deepEqual(
        prepared.value.actions
          .filter(({ performer }): boolean => performer === "ana")
          .map(({ program }): string => program),
        acts,
      );
    });

  test("dialogueShot prepares as a film", (): void => {
    const prepared = compiler.film.prepare(dialogueShot());
    assert.ok(
      prepared.success,
      prepared.success ? "" : JSON.stringify(prepared.errors),
    );
  });

  test("findingReport names the place, the fix and the accepted values", (): void => {
    const location = { file: "src/beat.ts", line: 7, column: 3 };
    const stage = new AutoMoviePerformanceBuilder({ id: "refused", location });
    stage.actor("ana", adult("ana"), {
      actions: AutoMovieMotionHumanChain.subject("ana", location).play(
        AutoMovieMotionHumanEveryday.stand({ hold: 1, sway: -0.01 }),
      ).actions,
    });
    const prepared = stage.compile(compiler);
    assert.ok(!prepared.success);
    const report: string = findingReport(prepared.errors).join("\n");
    assert.match(report, /src\/beat\.ts:7/u);
    assert.match(report, /received -0\.01/u);
    assert.match(report, /accepts 0 to any m/u);
  });
});
