import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { basename, resolve } from "node:path";
import { afterAll, beforeAll, describe, test } from "vitest";

import * as adult from "../../../scaffold/production/src/examples/adult";
import * as dialogueShot from "../../../scaffold/production/src/examples/dialogueShot";
import * as frame from "../../../scaffold/production/src/examples/frame";
import * as grasps from "../../../scaffold/production/src/examples/grasps";
import * as greetingBeat from "../../../scaffold/production/src/examples/greetingBeat";
import * as livingBeat from "../../../scaffold/production/src/examples/livingBeat";
import * as mugBeat from "../../../scaffold/production/src/examples/mugBeat";
import * as shows from "../../../scaffold/production/src/examples/shows";
import * as socialDuet from "../../../scaffold/production/src/examples/socialDuet";
import * as speaks from "../../../scaffold/production/src/examples/speaks";
import * as stage from "../../../scaffold/production/src/examples/stage";
import * as walks from "../../../scaffold/production/src/examples/walks";

/** The shipped folder of examples. */
const EXAMPLES: string = resolve(
  __dirname,
  "../../../scaffold/production/src/examples",
);

/** The shipped folder of the starter's own sources. */
const SOURCES: string = resolve(EXAMPLES, "..");

/**
 * Static module table so esbuild bundles every shipped example with the test
 * instead of falling back to an unbundled dynamic import per test.
 */
const EXAMPLE_MODULES: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
  adult,
  frame,
  grasps,
  shows,
  speaks,
  stage,
  walks,
  livingBeat,
  mugBeat,
  greetingBeat,
  dialogueShot,
  socialDuet,
};

/**
 * Every example a new production receives compiles through the installed compiler
 * without a finding. A new file joins without an entry here.
 */
describe("the examples of a new production", (): void => {
  let compiler: AutoMovieCompiler;
  beforeAll((): void => {
    compiler = new AutoMovieCompiler();
  });
  afterAll((): void => {
    compiler.close();
  });

  const files: readonly string[] = readdirSync(EXAMPLES).sort((a, b) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  test("every shipped example file is wired into the static bundle table", (): void => {
    assert.deepStrictEqual(
      Object.keys(EXAMPLE_MODULES).sort(),
      files.map((file: string): string => basename(file, ".ts")).sort(),
    );
  });

  for (const name of Object.keys(EXAMPLE_MODULES)) {
    const file: string = `${name}.ts`;
    test(`${name} reaches everything it declares`, (): void => {
      const example: unknown = EXAMPLE_MODULES[name]![name];
      assert.ok(typeof example === "function", `${file} exports ${name}`);
      // An example that takes an argument helps the others and declares no scene.
      if (example.length > 0) return;
      const made: stage.IStaged | dialogueShot.IDialogue = example();
      const declared = compiler.replace(made.declarations);
      assert.ok(declared.success, JSON.stringify(declared));
      // What a builder returns is plain data, as a stored module would hold it.
      assert.deepStrictEqual(JSON.parse(JSON.stringify(made)), made);
      if ("sequence" in made) {
        const film = compiler.film.prepare(made.sequence);
        assert.ok(film.success, film.success ? "" : JSON.stringify(film.errors));
      }
      for (const staging of stagingsOf(made)) {
        const compiled = compiler.staging.compile({ staging });
        if (!compiled.success)
          assert.fail(
            compiled.errors.map(AutoMovieCompiler.describe).join("\n"),
          );
      }
    });
  }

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

  /** What an example plays: its staging, or those of the shots of its film. */
  function stagingsOf(
    made: stage.IStaged | dialogueShot.IDialogue,
  ): stage.IStaged["staging"][] {
    if ("staging" in made) return [made.staging];
    return made.sequence.entries.flatMap((entry): stage.IStaged["staging"][] => {
      assert.ok(entry.type === "play" && entry.shot.type === "shot");
      const { scene } = entry.shot;
      assert.ok(scene.type === "scene" && "staging" in scene);
      assert.ok(scene.staging.type === "staging");
      return [scene.staging];
    });
  }
});
