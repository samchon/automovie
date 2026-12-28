import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { basename, resolve } from "node:path";
import { SyntaxKind } from "typescript/ast";
import { createScanner } from "typescript/ast/scanner";
import { test } from "vitest";

/** The folder `src` of this package. */
const SOURCE: string = resolve(__dirname, "../../..");

/** Tokens of the code, including expressions in templates. A literal never names a motion. */
function tokensOf(code: string): readonly string[] {
  const scanner = createScanner(true, undefined, code);
  const tokens: string[] = [];
  const templates: number[] = [];
  let depth = 0;
  for (;;) {
    let kind = scanner.scan();
    if (kind === SyntaxKind.EndOfFile) return tokens;
    if (kind === SyntaxKind.OpenBraceToken) ++depth;
    if (kind === SyntaxKind.CloseBraceToken) {
      if (templates.at(-1) === depth) {
        kind = scanner.reScanTemplateToken(false);
        if (kind === SyntaxKind.TemplateTail) templates.pop();
      } else --depth;
    }
    if (kind === SyntaxKind.TemplateHead) templates.push(depth);
    if (kind === SyntaxKind.SlashToken && ["=", "(", ",", "return", "=>"].includes(tokens.at(-1) ?? ""))
      scanner.reScanSlashToken();
    tokens.push(scanner.getTokenText());
  }
}

/** Alongside groups, the public frame, grip, variation, attachment and step builders supply parts of acts. */
const PARTS = new Set(["AutoMovieMotionGrip.closes", "AutoMovieMotionControl.attach", "AutoMovieMotionWalk.evenSteps"]);
function unstaged(paths: readonly string[], read: (path: string) => string): string[] {
  const published = new Map<string, string>();
  // One calling module, or null when two distinct modules already call the same member.
  const used = new Map<string, string | null>();
  for (const path of paths) {
    const code = read(path);
    if (!code.includes("AutoMovieMotion")) continue;
    const tokens = tokensOf(code);
    const owner = basename(path, ".ts");
    const publishes = /^(primitives|templates)\//.test(path);
    const names = new Map<string, string>();
    for (const [i, name] of tokens.entries()) {
      if (name.startsWith("AutoMovieMotion") && tokens[i + 1] === "as" && ["{", ","].includes(tokens[i - 1]!))
        names.set(tokens[i + 2]!, name);
      if (publishes && name === "export" && tokens[i + 1] === "function") {
        let depth = 0;
        for (let j = i + 3; j < tokens.length; ++j) {
          if (tokens[j] === "(") ++depth;
          if (tokens[j] === ")" && --depth === 0) {
            const motion = `${owner}.${tokens[i + 2]}`;
            if ((tokens[j + 1] === ":" && tokens[j + 2] === "IAutoMovieStagingGroup" && tokens[j + 3] === "{") ||
              owner === "AutoMovieMotionFrame" || owner === "AutoMovieMotionVariation" || PARTS.has(motion))
              published.set(motion, path);
            break;
          }
        }
      }
      if (tokens[i + 1] !== "." || tokens[i + 3] !== "(") continue;
      const source = names.get(name) ?? name;
      if (!source.startsWith("AutoMovieMotion")) continue;
      const motion = `${source}.${tokens[i + 2]}`;
      const first = used.get(motion);
      used.set(motion, first === undefined || first === path ? path : null);
    }
  }
  return [...published].flatMap(([motion, owner]) => !used.has(motion) || used.get(motion) === owner ? [motion] : []);
}

test.each([8, 16])("Require an invoked public motion for every advertised catalogue entry, %i callers", (count) => {
  const sources = new Map([["templates/AutoMovieMotionA.ts", `export namespace AutoMovieMotionA {
    export function hold(): IAutoMovieStagingGroup { return AutoMovieMotionA.hold(); }
  }`]]);
  for (let i = 0; i < count; ++i)
    sources.set(`case${i}.ts`, 'import { AutoMovieMotionA as A } from "./A"; const unused = A.hold;');
  for (const call of ["A.hold()", "A.hold", "A.hold()"]) {
    sources.set("case0.ts", `import { AutoMovieMotionA as A } from "./A"; const use = ${call};`);
    let reads = 0;
    const missing = unstaged([...sources.keys()], (file) => {
      ++reads;
      return sources.get(file)!;
    });
    assert.deepEqual(missing, call === "A.hold" ? ["AutoMovieMotionA.hold"] : []);
    assert.equal(reads, count + 1);
  }
});

test("every published motion has a staged use", (): void => {
  const paths = readdirSync(SOURCE, { recursive: true, encoding: "utf8" })
    .map((path) => path.replaceAll("\\", "/"))
    .filter((path) => path.endsWith(".ts") && !path.endsWith(".test.ts"));
  assert.deepEqual(unstaged(paths, (path) => readFileSync(resolve(SOURCE, path), "utf8")), []);
});

test("a use belongs to a different module, also under an alias and inside an expression", (): void => {
  for (const count of [1, 32, 64]) {
    let reads = 0;
    const modules = new Map<string, string>([
      ["primitives/AutoMovieMotionA.ts", `export namespace AutoMovieMotionA {
        export function alone(): IAutoMovieStagingGroup { return AutoMovieMotionA.alone(); }
        export function used(): IAutoMovieStagingGroup { return AutoMovieMotionA.used(); }
      }`],
    ]);
    for (let i = 0; i < count; ++i)
      modules.set(`case${i}.ts`, [
        'import { AutoMovieMotionA as A } from "./A";',
        '// AutoMovieMotionA.alone()',
        'const link = "AutoMovieMotionA.alone";',
        'const description = `AutoMovieMotionA.alone ${A.used()} kept`;',
      ].join("\n"));
    const missing = unstaged([...modules.keys()], (path) => {
      ++reads;
      return modules.get(path)!;
    });
    assert.deepEqual(missing, ["AutoMovieMotionA.alone"]);
    assert.equal(reads, count + 1);
  }
});
