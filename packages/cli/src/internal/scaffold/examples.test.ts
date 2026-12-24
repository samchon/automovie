import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { basename, resolve } from "node:path";
import { afterAll, beforeAll, describe, test } from "vitest";

import type { IDialogue } from "../../../scaffold/production/src/examples/dialogueShot";
import type { IStaged } from "../../../scaffold/production/src/examples/stage";

/** The shipped folder of examples. */
const EXAMPLES: string = resolve(
  __dirname,
  "../../../scaffold/production/src/examples",
);

/** The shipped folder of the starter's own sources. */
const SOURCES: string = resolve(EXAMPLES, "..");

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

  for (const file of readdirSync(EXAMPLES)) {
    const name: string = basename(file, ".ts");
    test(`${name} reaches everything it declares`, async (): Promise<void> => {
      const example: unknown = (
        await import(`../../../scaffold/production/src/examples/${name}.ts`)
      )[name];
      assert.ok(typeof example === "function", `${file} exports ${name}`);
      // An example that takes an argument helps the others and declares no scene.
      if (example.length > 0) return;
      const made: IStaged | IDialogue = example();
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
  for (const file of readdirSync(SOURCES, { encoding: "utf8", recursive: true }))
    if (file.endsWith(".ts"))
      test(`Node loads ${file} by removing its types`, (): void => {
        assert.doesNotThrow((): void => {
          stripTypeScriptTypes(readFileSync(resolve(SOURCES, file), "utf8"));
        });
      });

  /** What an example plays: its staging, or those of the shots of its film. */
  function stagingsOf(made: IStaged | IDialogue): IStaged["staging"][] {
    if ("staging" in made) return [made.staging];
    return made.sequence.entries.flatMap((entry): IStaged["staging"][] => {
      assert.ok(entry.type === "play" && entry.shot.type === "shot");
      const { scene } = entry.shot;
      assert.ok(scene.type === "scene" && "staging" in scene);
      assert.ok(scene.staging.type === "staging");
      return [scene.staging];
    });
  }
});
