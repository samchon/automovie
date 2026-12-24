import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieErrorFeasible,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { basename, resolve } from "node:path";
import { afterAll, beforeAll, describe, test } from "vitest";

import type { IDialogue } from "../../../scaffold/production/src/examples/dialogueShot";
import { findingReport } from "../../../scaffold/production/src/examples/findingReport";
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
    test(`${name} states its position and reaches everything it declares`, async (): Promise<void> => {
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
          assert.fail(findingReport(compiled.errors).join("\n"));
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
    assert.deepEqual(
      findingReport([
        found({ kind: "range", minimum: 0, maximum: null, unit: "m" }),
      ]),
      [
        "src/beat.ts:7 < src/film.ts:3 statements.0.ramp: The ramp is negative.\n" +
          "  expected 0 or more, received -0.01\n" +
          "  State a ramp of 0 or more.\n" +
          "  accepts 0 to any m",
      ],
    );
    assert.equal(findingReport([found()])[0]!.includes("accepts"), false);
  });

  test("findingReport writes open, whole and empty choices", (): void => {
    const accepts = (feasible: IAutoMovieErrorFeasible): string =>
      findingReport([found(feasible)])[0]!.split("\n").at(-1)!.trim();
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

  /** A finding of the compiler with the values that it accepts. */
  function found(feasible?: IAutoMovieErrorFeasible): IAutoMovieCompilerFinding {
    return {
      domain: "compiler",
      kind: "range",
      severity: "error",
      path: "statements.0.ramp",
      producer: "staging",
      segments: ["statements", 0, "ramp"],
      sources: [
        { file: "src/beat.ts", line: 7, column: 3 },
        { file: "src/film.ts", line: 3, column: 1 },
      ],
      iterations: [],
      value: -0.01,
      expected: "0 or more",
      reason: "The ramp is negative.",
      fix: "State a ramp of 0 or more.",
      ...(feasible === undefined ? {} : { feasible }),
    };
  }
});
