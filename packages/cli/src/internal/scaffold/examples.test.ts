import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { basename, resolve } from "node:path";
import { describe, test } from "vitest";

import * as adult from "../../../scaffold/production/src/examples/adult";
import * as frame from "../../../scaffold/production/src/examples/frame";
import * as grasps from "../../../scaffold/production/src/examples/grasps";
import * as shows from "../../../scaffold/production/src/examples/shows";
import * as speaks from "../../../scaffold/production/src/examples/speaks";
import * as stage from "../../../scaffold/production/src/examples/stage";
import * as walks from "../../../scaffold/production/src/examples/walks";
import { compileShippedExample } from "../test/scaffold/compileShippedExample";

/** The shipped folder of examples. */
const EXAMPLES: string = resolve(
  __dirname,
  "../../../scaffold/production/src/examples",
);

/** The shipped folder of the starter's own sources. */
const SOURCES: string = resolve(EXAMPLES, "..");

/** Helper modules that take arguments and declare no standalone scene. */
const HELPER_MODULES: Readonly<
  Record<string, Readonly<Record<string, unknown>>>
> = {
  adult,
  frame,
  grasps,
  shows,
  speaks,
  stage,
  walks,
};

/** Full-staging examples compiled in dedicated parallel test files. */
const SCENE_EXAMPLES: readonly (readonly [string, string])[] = [
  ["dialogueShot", "exampleDialogueShot.test.ts"],
  ["greetingBeat", "exampleGreetingBeat.test.ts"],
  ["livingBeat", "exampleLivingBeat.test.ts"],
  ["mugBeat", "exampleMugBeat.test.ts"],
  ["socialDuet", "exampleSocialDuet.test.ts"],
];

/**
 * Every example a new production receives is statically wired into the test
 * suites and parses directly under Node type stripping.
 */
describe("the examples of a new production", (): void => {
  const files: readonly string[] = readdirSync(EXAMPLES).sort((a, b) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  test("every shipped example file is wired into the static bundle table", (): void => {
    assert.deepStrictEqual(
      [
        ...Object.keys(HELPER_MODULES),
        ...SCENE_EXAMPLES.map(([name]: readonly [string, string]): string => name),
      ].sort(),
      files.map((file: string): string => basename(file, ".ts")).sort(),
    );
    for (const [name, testFile] of SCENE_EXAMPLES)
      assert.ok(
        existsSync(resolve(__dirname, testFile)),
        `${name} has dedicated test file ${testFile}`,
      );
  });

  for (const [name, module] of Object.entries(HELPER_MODULES))
    test(`${name} reaches everything it declares`, (): void => {
      compileShippedExample(name, module);
    });

  // The commands of a production load its modules through Node, which removes
  // types and compiles nothing. The transform of this test would hide the fault.
  for (const file of readdirSync(SOURCES, {
    encoding: "utf8",
    recursive: true,
  }).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)))
    if (file.endsWith(".ts"))
      test(`Node loads ${file} by removing its types`, (): void => {
        assert.doesNotThrow((): void => {
          stripTypeScriptTypes(readFileSync(resolve(SOURCES, file), "utf8"));
        });
      });
});
