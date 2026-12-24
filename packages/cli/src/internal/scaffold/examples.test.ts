import { AutoMovieCompiler, AutoMoviePerformanceBuilder } from "@automovie/compiler";
import type {
  IAutoMovieMotionPerformance,
  IAutoMovieSequence,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
} from "@automovie/motions";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { basename, resolve } from "node:path";
import { afterAll, beforeAll, describe, test } from "vitest";

import { adult, WOMAN } from "../../../scaffold/production/src/examples/adult";
import { findingReport } from "../../../scaffold/production/src/examples/findingReport";

/** The shipped folder of examples. */
const EXAMPLES: string = resolve(
  __dirname,
  "../../../scaffold/production/src/examples",
);

/** The shipped folder of the starter's own sources. */
const SOURCES: string = resolve(EXAMPLES, "..");

/** Frames read in each second of a beat. */
const RATE: number = 24;

/**
 * Every example a new production receives prepares through the installed
 * compiler and plays on every frame. A new file joins without an entry here.
 */
describe("the examples of a new production", (): void => {
  let compiler: AutoMovieCompiler;
  beforeAll((): void => {
    compiler = new AutoMovieCompiler();
  });
  afterAll((): void => {
    compiler.close();
  });

  for (const file of readdirSync(EXAMPLES)) {
    const name: string = basename(file, ".ts");
    test(`${name} states its position and plays every act it declares`, async (): Promise<void> => {
      const path: string = resolve(EXAMPLES, file);
      const lines: string[] = readFileSync(path, "utf8").split(/\r?\n/u);
      const stated: string | undefined = lines
        .join("\n")
        .match(/file: "([^"]+)",\s*line: (\d+)/u)
        ?.slice(1)
        .join(":");
      if (stated !== undefined)
        assert.equal(
          stated,
          `src/examples/${file}:${
            lines.findIndex((line: string): boolean =>
              line.startsWith(`export function ${name}(`),
            ) + 1
          }`,
        );

      const example: unknown = (
        await import(`../../../scaffold/production/src/examples/${name}.ts`)
      )[name];
      assert.ok(typeof example === "function", `${file} exports ${name}`);
      // An example that takes an argument helps the others and declares no scene.
      if (example.length > 0) return;
      const declared: IAutoMovieMotionPerformance | IAutoMovieSequence = example();
      if (declared.type === "sequence") {
        const film = compiler.film.prepare(declared);
        assert.ok(film.success, film.success ? "" : JSON.stringify(film.errors));
      }
      for (const performance of performancesOf(declared)) {
        const prepared = compiler.motion.author.prepare(performance);
        if (!prepared.success)
          assert.fail(findingReport(prepared.errors).join("\n"));
        assert.equal(
          prepared.value.actions.length,
          performance.performers.reduce(
            (sum: number, { actions }): number => sum + actions.length,
            0,
          ),
        );
        for (let i: number = 0; i / RATE < prepared.value.interval.end; ++i) {
          const frame = prepared.value.read({ filmSecond: i / RATE, side: "right" });
          assert.ok(
            frame.success,
            frame.success ? "" : `${i / RATE} s: ${JSON.stringify(frame.errors)}`,
          );
        }
      }
    });
  }

  // The commands of a production load its modules through Node, which removes
  // types and compiles nothing. The transform of this test would hide the fault.
  for (const file of readdirSync(SOURCES, { encoding: "utf8", recursive: true }))
    if (file.endsWith(".ts"))
      test(`Node loads ${file} by removing its types`, (): void => {
        assert.doesNotThrow((): void => {
          stripTypeScriptTypes(readFileSync(resolve(SOURCES, file), "utf8"));
        });
      });

  test("findingReport names the place, the fix and the accepted values", (): void => {
    const location = { file: "src/beat.ts", line: 7, column: 3 };
    const stage = new AutoMoviePerformanceBuilder({ id: "refused", location });
    stage.actor("ana", adult("ana", WOMAN), {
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

  test("findingReport writes open, whole and empty choices", (): void => {
    const [finding] = refused();
    const accepts = (feasible: object): string =>
      findingReport([{ ...finding!, feasible } as typeof finding & object])[0]!
        .split("\n")
        .at(-1)!
        .trim();
    assert.equal(
      accepts({ kind: "range", minimum: 0, maximum: 4, unit: "", open: "minimum", whole: true }),
      "accepts above 0 to 4, whole numbers only",
    );
    assert.equal(
      accepts({ kind: "range", minimum: null, maximum: 2, unit: "s", open: "both" }),
      "accepts any to below 2 s",
    );
    assert.equal(
      accepts({ kind: "alternatives", values: ["left", "right"] }),
      "accepts left, right",
    );
    assert.equal(accepts({ kind: "alternatives", values: [] }), "accepts no other value");
  });

  /** What an example plays: itself, or the performances its shots declare. */
  function performancesOf(
    declared: IAutoMovieMotionPerformance | IAutoMovieSequence,
  ): IAutoMovieMotionPerformance[] {
    if (declared.type === "performance") return [declared];
    return declared.entries.flatMap((entry): IAutoMovieMotionPerformance[] => {
      if (entry.type !== "play" || entry.shot.type !== "shot") return [];
      const { scene } = entry.shot;
      if (scene.type !== "scene") return [];
      assert.ok("performance" in scene, `${scene.id} plays a performance`);
      const { performance } = scene;
      return performance?.type === "performance" ? [performance] : [];
    });
  }

  /** The findings of a performance without a source position. */
  function refused() {
    const stage = new AutoMoviePerformanceBuilder({
      id: "refused",
      location: { file: "", line: 0, column: 0 },
    });
    const prepared = stage.compile(compiler);
    assert.ok(!prepared.success);
    return prepared.errors;
  }
});
