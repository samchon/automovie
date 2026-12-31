import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

const PACKAGE_ROOT: string = path.resolve(__dirname, "..");
const PREDICATE_ROOT: string = path.join(PACKAGE_ROOT, "predicate");

interface IOperation {
  readonly identity: string;
  readonly source: string;
}
interface IAnswer {
  readonly identity: string;
  readonly source: string;
  readonly mirror: string;
  readonly status: string | null;
  readonly malformed: readonly string[];
  readonly headings: number;
}

interface IPopulationResult {
  readonly errors: readonly string[];
  readonly counts: {
    readonly primitiveFiles: number;
    readonly templateFiles: number;
    readonly primitiveFunctions: number;
    readonly templateFunctions: number;
    readonly primitiveMirrors: number;
    readonly templateMirrors: number;
    readonly primitiveAnswers: number;
    readonly templateAnswers: number;
  };
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
}

function collectFiles(root: string, suffix: string): string[] {
  const found: string[] = [];
  if (!fs.existsSync(root)) return found;
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const target = path.join(root, entry.name);
    if (entry.isDirectory()) found.push(...collectFiles(target, suffix));
    else if (entry.isFile() && entry.name.endsWith(suffix)) found.push(target);
  }
  return found.sort();
}

function relative(root: string, file: string): string {
  return path.relative(root, file).replaceAll("\\", "/");
}

function moduleOperations(file: string, source: string): IOperation[] {
  const operations: IOperation[] = [];
  let namespace: string | null = null;
  for (const raw of stripComments(source).split(/\r?\n/u)) {
    const line = raw.trim();
    const ns = /^export\s+namespace\s+([A-Za-z_$][\w$]*)/u.exec(line);
    if (ns && namespace === null) {
      namespace = ns[1]!;
      continue;
    }
    if (namespace !== null && /^\}\s*$/u.test(raw)) {
      namespace = null;
      continue;
    }
    const fn = /^export\s+function\s+([A-Za-z_$][\w$]*)/u.exec(line);
    if (fn) operations.push({
      identity: namespace === null ? fn[1]! : `${namespace}.${fn[1]!}`,
      source: file,
    });
  }
  return operations;
}

function parseBarrel(file: string, source: string, files: ReadonlyMap<string, string>): string[] {
  const targets: string[] = [];
  for (const match of stripComments(source).matchAll(/^export\s+\*\s+from\s+["']([^"']+)["']\s*;?/gmu)) {
    const base = path.posix.normalize(path.posix.join(path.posix.dirname(file), match[1]!));
    const target = [base, `${base}.ts`, `${base}/index.ts`].find((candidate) => files.has(candidate));
    if (target) targets.push(target);
  }
  return targets;
}

function inspectPopulation(files: ReadonlyMap<string, string>): IPopulationResult {
  const errors: string[] = [];
  const counts = {
    primitiveFiles: 0, templateFiles: 0,
    primitiveFunctions: 0, templateFunctions: 0,
    primitiveMirrors: 0, templateMirrors: 0,
    primitiveAnswers: 0, templateAnswers: 0,
  };
  const rootIndex = files.get("src/index.ts");
  if (rootIndex === undefined) return { errors: ["missing src/index.ts"], counts };
  const rootTargets = parseBarrel("src/index.ts", rootIndex, files);
  for (const layer of ["primitives", "templates"] as const) {
    const barrel = `src/${layer}/index.ts`;
    if (!rootTargets.includes(barrel)) errors.push(`root barrel omits ${barrel}`);
  }

  for (const layer of ["primitives", "templates"] as const) {
    const prefix = `src/${layer}/`;
    const sourceFiles = [...files.keys()].filter((file) =>
      file.startsWith(prefix) && file.endsWith(".ts") && !file.endsWith(".test.ts") && !file.endsWith("/index.ts"));
    if (layer === "primitives") counts.primitiveFiles = sourceFiles.length;
    else counts.templateFiles = sourceFiles.length;

    // Independently discover every operation from source.
    const sourceOperations = new Map<string, string>();
    const sourceOrigins = new Map<string, Set<string>>();
    for (const file of sourceFiles) {
      for (const operation of moduleOperations(file, files.get(file)!)) {
        const origins = sourceOrigins.get(operation.identity) ?? new Set<string>();
        origins.add(file);
        sourceOrigins.set(operation.identity, origins);
        sourceOperations.set(operation.identity, file);
      }
    }
    for (const [identity, origins] of sourceOrigins) {
      if (origins.size > 1) errors.push(`${identity}: duplicate source definition in ${[...origins].join(", ")}`);
    }

    // Trace the root barrel through re-exports to definitions.
    const visited = new Set<string>();
    const exported = new Map<string, string>();
    const queue = [`src/${layer}/index.ts`];
    while (queue.length > 0) {
      const file = queue.shift()!;
      if (visited.has(file)) continue;
      visited.add(file);
      const source = files.get(file);
      if (source === undefined) continue;
      const isBarrel = file.endsWith("/index.ts") || /^export\s+\*\s+from\s+["']/mu.test(stripComments(source));
      if (isBarrel) {
        for (const target of parseBarrel(file, source, files)) {
          if (!target.startsWith(prefix)) {
            errors.push(`${file}: barrel leaves ${layer}: ${target}`);
            continue;
          }
          queue.push(target);
        }
        continue;
      }
      for (const operation of moduleOperations(file, source)) {
        const prior = exported.get(operation.identity);
        if (prior !== undefined && prior !== file) {
          errors.push(`${operation.identity}: exported by both ${prior} and ${file}`);
        }
        exported.set(operation.identity, file);
      }
    }
    for (const file of sourceFiles) {
      if (!visited.has(file)) errors.push(`${file}: not exported through src/${layer}/index.ts`);
    }
    for (const [identity, origin] of sourceOperations) {
      if (!exported.has(identity)) errors.push(`${identity}: missing barrel export (source ${origin})`);
    }
    for (const identity of exported.keys()) {
      if (!sourceOperations.has(identity)) errors.push(`${identity}: barrel exports an operation with no source definition`);
    }
    const functionCount = sourceOperations.size;
    if (layer === "primitives") counts.primitiveFunctions = functionCount;
    else counts.templateFunctions = functionCount;

    // Independently parse every predicate mirror and answer.
    const predicatePrefix = `predicate/${layer}/`;
    const mirrors = [...files.keys()].filter((file) => file.startsWith(predicatePrefix) && file.endsWith(".md"));
    if (layer === "primitives") counts.primitiveMirrors = mirrors.length;
    else counts.templateMirrors = mirrors.length;
    const answers = new Map<string, IAnswer[]>();
    for (const mirror of mirrors) {
      const lines = files.get(mirror)!.split(/\r?\n/u);
      let current: { identity: string; source: string; lines: string[] } | null = null;
      const blocks: { identity: string; source: string; lines: string[] }[] = [];
      for (const line of lines) {
        const header = /^#\s+(src\/[^\s#]+)#([^\s]+)\s*$/u.exec(line);
        if (header) {
          if (current !== null) blocks.push(current);
          current = { identity: header[2]!, source: header[1]!, lines: [] };
          continue;
        }
        if (current !== null) current.lines.push(line);
      }
      if (current !== null) blocks.push(current);
      if (blocks.length === 0) errors.push(`${mirror}: empty predicate mirror`);
      for (const block of blocks) {
        const malformed: string[] = [];
        let status: string | null = null;
        let statusCount = 0;
        let headings = 0;
        for (const line of block.lines) {
          if (/^##\s+/u.test(line)) headings += 1;
          if (/^-\s+satisfied\s*:/u.test(line)) {
            statusCount += 1;
            const match = /^-\s+satisfied:\s*(true|false)\s*$/u.exec(line);
            if (match) status = match[1]!;
            else malformed.push(line.trim());
          }
        }
        if (statusCount !== 1) errors.push(`${mirror}#${block.identity}: ${statusCount} satisfaction statuses`);
        if (headings !== 1) errors.push(`${mirror}#${block.identity}: ${headings} contract headings`);
        if (malformed.length > 0) errors.push(`${mirror}#${block.identity}: malformed status ${malformed.join(" | ")}`);
        const expectedMirror = "predicate/" + block.source.replace(/^src\//u, "").replace(/\.ts$/u, ".md");
        if (mirror !== expectedMirror) {
          errors.push(`${mirror}#${block.identity}: wrong mirror, expected ${expectedMirror}`);
        }
        if (!block.source.startsWith(prefix)) {
          errors.push(`${mirror}#${block.identity}: wrong layer source ${block.source}`);
        }
        const answer: IAnswer = {
          identity: block.identity,
          source: block.source,
          mirror,
          status,
          malformed,
          headings,
        };
        answers.set(block.identity, [...(answers.get(block.identity) ?? []), answer]);
      }
    }
    let answerCount = 0;
    for (const [identity, list] of answers) {
      if (list.length > 1) errors.push(`${identity}: duplicate answer (${list.map((item) => item.mirror).join(", ")})`);
      answerCount += list.length;
      if (!sourceOperations.has(identity)) errors.push(`${identity}: predicate answer without a public function`);
      for (const answer of list) {
        if (answer.source !== sourceOperations.get(identity)) {
          errors.push(`${identity}: answer names ${answer.source}, expected ${sourceOperations.get(identity) ?? "none"}`);
        }
      }
    }
    for (const identity of sourceOperations.keys()) {
      if (!answers.has(identity)) errors.push(`${identity}: missing predicate answer`);
    }
    const expectedMirrors = new Set([...sourceOperations.values()]
      .map((source) => "predicate/" + source.replace(/^src\//u, "").replace(/\.ts$/u, ".md")));
    for (const mirror of mirrors) {
      if (!expectedMirrors.has(mirror)) errors.push(`${mirror}: predicate mirror without a public function source`);
    }
    if (layer === "primitives") counts.primitiveAnswers = answerCount;
    else counts.templateAnswers = answerCount;
  }
  return { errors: [...new Set(errors)].sort(), counts };
}

function diskFiles(): Map<string, string> {
  const files = new Map<string, string>();
  for (const file of collectFiles(path.join(PACKAGE_ROOT, "src"), ".ts")) {
    files.set(relative(PACKAGE_ROOT, file), fs.readFileSync(file, "utf8"));
  }
  for (const file of collectFiles(PREDICATE_ROOT, ".md")) {
    files.set(relative(PACKAGE_ROOT, file), fs.readFileSync(file, "utf8"));
  }
  return files;
}

test("primitive and template evidence populations match the public exports and predicate mirrors", () => {
  const result = inspectPopulation(diskFiles());
  assert.deepEqual(result.errors, []);
  assert.ok(result.counts.primitiveFiles > 0 && result.counts.templateFiles > 0);
  assert.ok(result.counts.primitiveFunctions > 0 && result.counts.templateFunctions > 0);
  assert.ok(result.counts.primitiveMirrors > 0 && result.counts.templateMirrors > 0);
  assert.ok(result.counts.primitiveAnswers >= result.counts.primitiveFunctions);
  assert.ok(result.counts.templateAnswers >= result.counts.templateFunctions);
});

test("evidence population guard rejects missing barrel exports, duplicate answers, wrong-layer mirrors and malformed statuses", () => {
  const base = {
    "src/index.ts": 'export * from "./primitives";\nexport * from "./templates";\n',
    "src/primitives/index.ts": 'export * from "./A";\n',
    "src/templates/index.ts": 'export * from "./B";\n',
    "src/primitives/A.ts": 'export namespace A {\n  export function part(): void {}\n}\n',
    "src/templates/B.ts": 'export namespace B {\n  export function part(): void {}\n}\n',
    "predicate/primitives/A.md": "# src/primitives/A.ts#A.part\n\n## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation\n\nA delegates.\n\n- satisfied: true\n",
    "predicate/templates/B.md": "# src/templates/B.ts#B.part\n\n## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation\n\nB delegates.\n\n- satisfied: true\n",
  };
  assert.deepEqual(inspectPopulation(new Map(Object.entries(base))).errors, []);

  const missingBarrel = {
    ...base,
    "src/primitives/C.ts": "export namespace C {\n  export function part(): void {}\n}\n",
  };
  assert.ok(inspectPopulation(new Map(Object.entries(missingBarrel))).errors.some((line) => line.includes("C.part: missing barrel export")));

  const duplicateAnswer = {
    ...base,
    "predicate/primitives/A.md": base["predicate/primitives/A.md"] + "\n# src/primitives/A.ts#A.part\n\n## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation\n\nAgain.\n\n- satisfied: true\n",
  };
  assert.ok(inspectPopulation(new Map(Object.entries(duplicateAnswer))).errors.some((line) => line.includes("duplicate answer")));

  const wrongLayer = {
    ...base,
    "predicate/primitives/A.md": "# src/templates/B.ts#B.part\n\n## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation\n\nB delegates.\n\n- satisfied: true\n",
  };
  assert.ok(inspectPopulation(new Map(Object.entries(wrongLayer))).errors.some((line) => line.includes("wrong mirror") || line.includes("wrong layer")));

  const malformed = {
    ...base,
    "predicate/primitives/A.md": base["predicate/primitives/A.md"].replace("- satisfied: true", "- satisfied: maybe"),
  };
  assert.ok(inspectPopulation(new Map(Object.entries(malformed))).errors.some((line) => line.includes("malformed status")));
});
