import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { basename, resolve } from "node:path";
import { test } from "vitest";

/** The folder `src` of this package. */
const SOURCE: string = resolve(__dirname, "../../..");

/** The code of each module by its path, without comments, so that a link in one is no use. */
const MODULES: ReadonlyMap<string, string> = new Map(
  readdirSync(SOURCE, { recursive: true, encoding: "utf8" })
    .map((path) => path.replaceAll("\\", "/"))
    .filter((path) => path.endsWith(".ts") && !path.endsWith(".test.ts"))
    .map((path) => [path, readFileSync(resolve(SOURCE, path), "utf8").replace(/\/\*[^]*?\*\/|\/\/.*$/gm, "")]),
);

/**
 * A published motion is a function of a primitive or a template that returns an act. It is staged
 * where a case calls it, or where another module does that builds on it: that module's own motion
 * is then the one to stage. A call from its own module does not count.
 */
test("every published motion has a staged use", (): void => {
  const unstaged: readonly string[] = [...MODULES]
    .filter(([path]) => /^(primitives|templates)\//.test(path))
    .flatMap(([path, code]) => {
      const elsewhere: readonly string[] = [...MODULES].flatMap(([other, text]) => (other === path ? [] : [text]));
      return [...code.matchAll(/^ {2}export function (\w+)[^]*?\): ([^\n]+) \{$/gm)]
        .filter(([, , returned]) => returned === "IAutoMovieStagingGroup")
        .map(([, name]) => `${basename(path, ".ts")}.${name}`)
        .filter((motion) => !elsewhere.some((text) => new RegExp(`\\b${motion.replace(".", "\\.")}\\b`).test(text)));
    });
  assert.deepEqual(unstaged, []);
});
