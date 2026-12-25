import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";

import type * as dialogueShot from "../../../../scaffold/production/src/examples/dialogueShot";
import type * as stage from "../../../../scaffold/production/src/examples/stage";

/**
 * Compile one shipped scaffold example through an isolated compiler session and
 * verify its declarations, plain-data round trip, film sequence, and every
 * staging compile without findings.
 */
export function compileShippedExample(
  name: string,
  module: Readonly<Record<string, unknown>>,
): void {
  const file: string = `${name}.ts`;
  const example: unknown = module[name];
  assert.ok(typeof example === "function", `${file} exports ${name}`);
  // An example that takes an argument helps the others and declares no scene.
  if (example.length > 0) return;
  const made: stage.IStaged | dialogueShot.IDialogue = example();
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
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
  } finally {
    compiler.close();
  }
}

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
