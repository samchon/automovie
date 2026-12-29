import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import * as path from "node:path";
import * as ts from "typescript/ast";
import { createFileSystem, createFileSystemLayer } from "typescript/fs";
import { API, type Project, type Symbol as Binding, SymbolFlags } from "typescript/sync";
import { test } from "vitest";

import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";

const core = {
  archetypes: [
    "AutoMovieArchetypePart", "AutoMovieArchetypeSketch", "AutoMovieArchetypeDetail",
    "AutoMovieArchetypeBand", "AutoMovieArchetypeUnits", "AutoMovieArchetypePaint",
    "AutoMovieArchetypeDensity", "AutoMovieArchetypeFriction", "AutoMovieArchetypeMaterial",
    "AutoMovieArchetypeSoundAbsorption",
  ],
  environments: [],
};

const layers = {
  primitives: ["internal/primitives", "primitives", "interface", "core"],
  templates: ["internal/templates", "primitives", "templates", "interface", "core"],
};

/** Bind the same source folders in the checkout and in isolated fault cases. */
function inspect(member: keyof typeof core, files?: Record<string, string>): string[] {
  const root = path.join(findWorkspaceRoot(process.cwd()), "packages", member).replaceAll("\\", "/");
  const config = root + "/tsconfig.json";
  const settings = JSON.stringify({
    compilerOptions: { noLib: true, types: ["*"], module: "commonjs" },
    include: ["src/primitives", "src/templates"],
    exclude: ["**/*.test.ts"],
  });
  const api = new API({ cwd: root });
  try {
    const snapshot = api.createSnapshot({
      openProjects: [config],
      fileSystem: files ? createFileSystem([
        [config, settings],
        ...Object.entries(files).map(([file, text]) => [root + "/src/" + file, text] as const),
      ]) : createFileSystemLayer([[config, settings]]),
    });
    try {
      const project = snapshot.getConfiguredProject(config);
      assert.ok(project);
      const src = root + "/src";
      const folders = files ? Object.keys(files).map((file) => file.split("/")[0]!) : readdirSync(src);
      return violations(project, src, core[member], new Set(folders.filter((name) => Object.hasOwn(layers, name))));
    } finally {
      snapshot.dispose();
    }
  } finally {
    api.close();
  }
}

/** Follow the binding selected from each barrel, including a value named by a type query. */
function violations(project: Project, src: string, operations: readonly string[], unchecked: Set<string>): string[] {
  const checker = project.checker;
  const errors: string[] = [];
  const visited = new Set<number>();
  const active = new Map<number, number>();
  const chain: string[] = [];

  function resolve(symbol: Binding): Binding {
    return symbol.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  }

  function relative(file: string): string {
    return path.relative(src, file).replaceAll("\\", "/");
  }

  function report(reason: string): void {
    errors.push(reason + ": " + chain.join(" -> "));
  }

  function references(node: ts.Node, self: Binding, skip?: ts.Node): Binding[] {
    const names: ts.Node[] = [];
    function collect(child: ts.Node): void {
      if (child === skip) return;
      if (ts.isIdentifier(child) || (ts.isStringLiteral(child) && ts.isElementAccessExpression(child.parent)))
        names.push(child);
      else child.forEachChild(collect);
    }
    node.forEachChild(collect);
    const result = new Map<number, Binding>();
    for (const [index, binding] of checker.getSymbolAtLocation(names).entries()) {
      const name = names[index]!;
      const parent = name.parent;
      let reference = ts.isShorthandPropertyAssignment(parent)
        ? checker.getShorthandAssignmentValueSymbol(parent) : binding;
      if (ts.isBindingElement(parent) && ts.isObjectBindingPattern(parent.parent) &&
        (parent.propertyName ?? parent.name) === name && ts.isIdentifier(name))
        reference = checker.getPropertyOfType(checker.getTypeAtLocation(parent.parent), name.text);
      if (!reference) continue;
      const target = resolve(reference);
      if (target.id === self.id || target.flags & SymbolFlags.Module &&
        (ts.isPropertyAccessExpression(parent) || ts.isQualifiedName(parent))) continue;
      result.set(target.id, target);
    }
    return [...result.values()];
  }

  function delegate(node: ts.FunctionDeclaration | ts.MethodDeclaration, layer: keyof typeof layers): void {
    const statements = node.body?.statements;
    const only = statements?.length === 1 ? statements[0] : undefined;
    const call = only && ts.isReturnStatement(only) ? only.expression : undefined;
    if (call && ts.isCallExpression(call) && call.arguments.length === node.parameters.length &&
      node.parameters.every((parameter, index) => !parameter.initializer &&
        ts.isIdentifier(parameter.name) && parameter.name.text === call.arguments[index]!.getText())) {
      const symbol = checker.getSymbolAtLocation(call.expression);
      const body = symbol && resolve(symbol);
      if (body && body.flags & SymbolFlags.Function) {
        visit(body, ["internal/" + layer]);
        return;
      }
    }
    report("Expected one delegated call");
  }

  function visit(target: Binding, allowed?: string[]): void {
    for (const handle of target.declarations) {
      const node = handle.resolve();
      if (!node || ts.isSourceFile(node)) continue;
      if (!ts.isFunctionDeclaration(node) && !ts.isVariableDeclaration(node) &&
        !ts.isTypeAliasDeclaration(node) && !ts.isInterfaceDeclaration(node) &&
        !ts.isModuleDeclaration(node) && !ts.isClassDeclaration(node) && !ts.isMethodDeclaration(node)) continue;
      const file = relative(node.getSourceFile().fileName);
      if (allowed?.includes("interface") && file.startsWith("../../interface/")) continue;
      if (allowed?.includes("core") && operations.some((name) => file === "models/core/" + name + ".ts" &&
        (target.name === name || target.getParent()?.name === name))) continue;
      const folder = /^(?:internal\/)?(?:primitives|templates)(?=\/)/u.exec(file)?.[0];
      const layer = folder === "primitives" || folder === "templates" ? folder : undefined;
      const start = active.get(target.id);
      chain.push(file + "#" + target.name);
      if (!folder || (allowed && !allowed.includes(folder))) report("Forbidden dependency");
      else if (start !== undefined) {
        if (target.flags & (SymbolFlags.Function | SymbolFlags.Method) &&
          chain.slice(start).some((step) => step.startsWith("templates/"))) report("Template cycle");
      } else if (!visited.has(target.id) && !ts.isModuleDeclaration(node)) {
        active.set(target.id, chain.length - 1);
        const next = layers[layer ?? (folder === "internal/templates" ? "templates" : "primitives")];
        if (layer && (ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node))) {
          for (const type of references(node, target, node.body)) visit(type, next);
          delegate(node, layer);
        } else if (layer && ts.isVariableDeclaration(node)) report("Expected one delegated call");
        else for (const reference of references(node, target)) visit(reference, next);
        active.delete(target.id);
        visited.add(target.id);
      }
      chain.pop();
    }
  }

  const roots = new Set<number>();
  function start(symbol: Binding): void {
    const target = resolve(symbol);
    if (roots.has(target.id)) return;
    roots.add(target.id);
    const source = target.valueDeclaration?.resolve()?.getSourceFile();
    if (!source || !/^(primitives|templates)\//u.test(relative(source.fileName))) return;
    if (target.flags & (SymbolFlags.Module | SymbolFlags.Class)) {
      for (const child of checker.getExportsOfModule(target)) start(child);
    } else if (target.flags & (SymbolFlags.Function | SymbolFlags.Method | SymbolFlags.Variable)) {
      unchecked.delete(relative(source.fileName).split("/")[0]!);
      visit(target);
    }
  }

  for (const file of project.program.getSourceFileNames()) {
    if (!/^(primitives|templates)\/(?!.*\.test\.ts$).*\.ts$/u.test(relative(file))) continue;
    const source = project.program.getSourceFile(file)!;
    const module = checker.getSymbolAtLocation(source);
    assert.ok(module, file);
    for (const symbol of checker.getExportsOfModule(module)) start(symbol);
  }
  for (const folder of unchecked) errors.push("No public operation in " + folder);
  return errors;
}

const runner = {
  "templates/Runner.ts": 'import { build } from "../internal/templates/build"; export namespace Runner { export function make(x: number) { return build(x); } }',
  "internal/part-templates/cart.ts": "export function declareCartPart(x: number) { return x; }",
  "models/Cart.ts": "export namespace AutoMovieArchetypeCart { export function part(x: number) { return x; } }",
};
const route = "templates/Runner.ts#make -> internal/templates/build.ts#build";

function build(source: string, other: Record<string, string> = {}): string[] {
  return inspect("archetypes", { ...runner, "internal/templates/build.ts": source, ...other });
}

test("refuses a template that reaches a private builder", () => {
  const direct = 'import { declareCartPart } from "../part-templates/cart"; export function build(x: number) { return declareCartPart(x); }';
  assert.deepEqual(build(direct), ["Forbidden dependency: " + route + " -> internal/part-templates/cart.ts#declareCartPart"]);
});

test("refuses a place template that reaches a private builder through a helper", () => {
  const errors = inspect("environments", {
    "templates/Room.ts": 'import { furnish } from "../internal/templates/furnish"; export function room() { return furnish(); }',
    "internal/templates/furnish.ts": 'import { fill } from "./fill"; export function furnish() { return fill(); }',
    "internal/templates/fill.ts": 'import { seat } from "../rooms/seat"; export function fill() { return seat(); }',
    "internal/rooms/seat.ts": "export function seat() { return 1; }",
  });
  assert.deepEqual(errors, [
    "Forbidden dependency: templates/Room.ts#room -> internal/templates/furnish.ts#furnish -> internal/templates/fill.ts#fill -> internal/rooms/seat.ts#seat",
  ]);
});

test("reports every helper between a template and a private builder", () => {
  assert.deepEqual(build('import { helper } from "./helper"; export function build(x: number) { return helper(x); }', {
    "internal/templates/helper.ts": 'import { declareCartPart } from "../part-templates/cart"; export function helper(x: number) { return declareCartPart(x); }',
  }), ["Forbidden dependency: " + route + " -> internal/templates/helper.ts#helper -> internal/part-templates/cart.ts#declareCartPart"]);
});

test("follows a renamed builder through a namespace and a barrel", () => {
  assert.deepEqual(build('import * as kit from "../../barrel"; export function build(x: number) { return kit.other(x); }', {
    "barrel.ts": 'export { declareCartPart as other } from "./internal/part-templates/cart";',
  }), ["Forbidden dependency: " + route + " -> internal/part-templates/cart.ts#declareCartPart"]);
});

test("refuses a helper that uses the public subject", () => {
  const errors = build('import { helper } from "./helper"; export function build(x: number) { return helper(x); }', {
    "internal/templates/helper.ts": 'import { AutoMovieArchetypeCart } from "../../models/Cart"; export function helper(x: number) { return AutoMovieArchetypeCart.part(x); }',
  });
  assert.deepEqual(errors, ["Forbidden dependency: " + route + " -> internal/templates/helper.ts#helper -> models/Cart.ts#part"]);
});

test("a value in a type query cannot make a new subject a core operation", () => {
  const errors = build('import type { Fake } from "../../models/core/Fake"; export function build(x: typeof Fake) { return x; }', {
    "models/core/Fake.ts": "export const Fake = 1;",
  });
  assert.deepEqual(errors, ["Forbidden dependency: " + route + " -> models/core/Fake.ts#Fake"]);
});

test("reports a primitive reaching a template and a template cycle separately", () => {
  const errors = build('import { other } from "../../templates/Other"; export function build(x: number) { return other(x); }', {
    "templates/Other.ts": 'import { next } from "../internal/templates/next"; export function other(x: number) { return next(x); }',
    "internal/templates/next.ts": 'import { Runner } from "../../templates/Runner"; export function next(x: number) { return Runner.make(x); }',
    "primitives/Grip.ts": 'import { hold } from "../internal/primitives/hold"; export function grip(x: number) { return hold(x); }',
    "internal/primitives/hold.ts": 'import { other } from "../../templates/Other"; export function hold(x: number) { return other(x); }',
  });
  assert.equal(errors.length, 2, errors.join("\n"));
  assert.ok(errors.includes("Forbidden dependency: primitives/Grip.ts#grip -> internal/primitives/hold.ts#hold -> templates/Other.ts#other"));
  assert.ok(errors.some((error) => error.startsWith("Template cycle: ") && error.includes(route)));
});

test("accepts selected core, primitive and template exports of a mixed barrel", () => {
  assert.deepEqual(build('import * as kit from "../../barrel"; export function build(x: number) { return kit.Part.leaf(kit.other(kit.grip(x))); }', {
    "barrel.ts": 'export * from "./models/Cart"; export { AutoMovieArchetypePart as Part } from "./models/core/AutoMovieArchetypePart"; export * from "./primitives/Grip"; export * from "./templates/Other";',
    "models/core/AutoMovieArchetypePart.ts": 'import { declareCartPart } from "../../internal/part-templates/cart"; export namespace AutoMovieArchetypePart { export function leaf(x: number) { return declareCartPart(x); } }',
    "templates/Other.ts": 'import { next } from "../internal/templates/next"; export function other(x: number) { return next(x); }',
    "internal/templates/next.ts": "export function next(x: number) { return x; }",
    "primitives/Grip.ts": 'import { hold } from "../internal/primitives/hold"; export function grip(x: number) { return hold(x); }',
    "internal/primitives/hold.ts": "export function hold(x: number) { return x; }",
  }), []);
});

test("checks the public primitives and templates of both declaration packages", () => {
  assert.deepEqual(inspect("environments"), []);
  assert.deepEqual(inspect("archetypes"), []);
});

test("an empty barrel cannot count as a checked primitive", () => {
  assert.deepEqual(inspect("environments", { "primitives/index.ts": "export {};" }),
    ["No public operation in primitives"]);
});

test("refuses an environment helper that hides a private builder in a shorthand property", () => {
  const errors = inspect("environments", {
    "primitives/Opening.ts": 'import { declare } from "../internal/primitives/declare"; export function opening() { return declare(); }',
    "internal/primitives/declare.ts": 'import { make } from "./factory"; export function declare() { return make().plan(); }',
    "internal/primitives/factory.ts": 'import { plan } from "../rooms/plan"; export function make() { return { plan }; }',
    "internal/rooms/plan.ts": "export function plan() { return 1; }",
  });
  assert.deepEqual(errors, ["Forbidden dependency: primitives/Opening.ts#opening -> internal/primitives/declare.ts#declare -> internal/primitives/factory.ts#make -> internal/rooms/plan.ts#plan"]);
});

test("refuses a value hidden in the signature of a public delegate", () => {
  const errors = build("export function build(x: number) { return x; }", {
    "templates/Runner.ts": 'import { build } from "../internal/templates/build"; import type { Input } from "./Input"; export function make(x: Input) { return build(x); }',
    "templates/Input.ts": 'import { declareCartPart } from "../internal/part-templates/cart"; export type Input = ReturnType<typeof declareCartPart>;',
  });
  assert.deepEqual(errors, ["Forbidden dependency: templates/Runner.ts#make -> templates/Input.ts#Input -> internal/part-templates/cart.ts#declareCartPart"]);
});

test("refuses public logic and delegation outside the matching body folder", () => {
  assert.deepEqual(inspect("environments", {
    "primitives/Opening.ts": 'import { build } from "../internal/templates/build"; export function opening() { return build(); }',
    "internal/templates/build.ts": "export function build() { return 1; }",
    "templates/Plan.ts": "export const plan = () => 1;",
  }).sort(), [
    "Expected one delegated call: templates/Plan.ts#plan",
    "Forbidden dependency: primitives/Opening.ts#opening -> internal/templates/build.ts#build",
  ]);
});

test("a layer barrel does not make an unrelated subject a root", () => {
  assert.deepEqual(build("export function build(x: number) { return x; }", {
    "templates/index.ts": 'export * from "./Runner"; export * from "../models/Cart";',
    "models/Cart.ts": 'import { declareCartPart } from "../internal/part-templates/cart"; export function cart(x: number) { return declareCartPart(x); }',
  }), []);
});

test("does not let a public template delegate straight to a core operation", () => {
  assert.deepEqual(inspect("archetypes", {
    "templates/Runner.ts": 'import { AutoMovieArchetypePart } from "../models/core/AutoMovieArchetypePart"; export function make() { return AutoMovieArchetypePart.leaf(); }',
    "models/core/AutoMovieArchetypePart.ts": "export namespace AutoMovieArchetypePart { export function leaf() { return 1; } }",
  }), ["Forbidden dependency: templates/Runner.ts#make -> models/core/AutoMovieArchetypePart.ts#leaf"]);
});

test("rejects a declaration hidden by destructuring a barrel", () => {
  assert.deepEqual(build('import * as kit from "../../barrel"; export function build(x: number) { const { make } = kit; return make(x); }', {
    "barrel.ts": 'export { declareCartPart as make } from "./internal/part-templates/cart";',
  }), ["Forbidden dependency: " + route + " -> internal/part-templates/cart.ts#declareCartPart"]);
});

test("finds a template cycle that returns to a shared body", () => {
  const errors = build('import { other } from "../../templates/Runner"; export function build(x: number) { return other(x); }', {
    "templates/Runner.ts": 'import { build } from "../internal/templates/build"; export function make(x: number) { return build(x); } export function other(x: number) { return build(x); }',
  });
  assert.equal(errors.length, 1, errors.join("\n"));
  assert.match(errors[0]!, /^Template cycle: .*templates\/Runner\.ts#other/u);
});

test("a folder named core cannot grant a subject permission", () => {
  assert.deepEqual(build('import { cart } from "../../core/cart"; export function build(x: number) { return cart(x); }', {
    "core/cart.ts": "export function cart(x: number) { return x; }",
  }), ["Forbidden dependency: " + route + " -> core/cart.ts#cart"]);
});
