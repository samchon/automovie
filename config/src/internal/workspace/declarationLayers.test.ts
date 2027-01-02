import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import * as path from "node:path";
import * as ts from "typescript/ast";
import { createFileSystem, createFileSystemLayer } from "typescript/fs";
import { API, type Project, type Symbol, SymbolFlags } from "typescript/sync";
import { test } from "vitest";

import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";
import { commonArchetypeCalls } from "./testSupport/commonArchetypeCalls.ts";

const layers = {
  primitives: ["internal/primitives", "primitives", "interface"],
  templates: ["internal/templates", "primitives", "templates", "interface"],
};

type CommonCall = Pick<(typeof commonArchetypeCalls)[number], "caller" | "owner" | "original">;

// All three breeds already have a public provider. They add no inventory rows.
const breedCalls = ["Horse", "Pony", "Foal"].map((breed) => ({
  caller: "internal/templates/equid-breeds/declare" + breed + "Part.ts",
  owner: "templates/animals/AutoMovieArchetypeEquid.ts#AutoMovieArchetypeEquid.part",
}));

// Moving a composition out of its provider's directory must preserve its
// public calls. The barbell uses two operations through one Sleeve import.
const coat = "garment-compositions/AutoMovieArchetypeCoat/garment-coat/";
const hoodie = "garment-compositions/AutoMovieArchetypeHoodie/garment-hoodie/";
const dress = "garment-compositions/AutoMovieArchetypeDress/garment-dress/declareDress";
const compositionCalls = ([
  [coat + "coatCollar", "garments", "Shirt", "collar"],
  [coat + "coatStyle", "garments", "Shirt", "cuffs"],
  [coat + "declareCoatBlock", "garments", "Shirt", "block"],
  [coat + "declareCoatDraft", "garments", "Shirt", "draft"],
  [hoodie + "hoodieStyle", "garments", "Shirt", "cuffs"],
  [hoodie + "declareHoodieBlock", "garments", "Shirt", "block"],
  [hoodie + "declareHoodieDraft", "garments", "Shirt", "draft"],
  [dress, "garments", "Shirt", "block"],
  [dress, "garments", "Skirt", "block"],
  ["gym-apparatus/gym-parts/barSleeves", "gym", "Sleeve", "part"],
  ["gym-apparatus/gym-parts/declareBarbellPart", "gym", "Sleeve", "part"],
  ["gym-apparatus/gym-parts/declareBarbellPart", "gym", "Sleeve", "bar"],
  ["transport/part-templates/land/declareHandCart", "vehicles", "ShoppingTrolley", "part"],
  ["transport/part-templates/land/declareHandCart", "vehicles", "Wheelbarrow", "part"],
] as const).map(([file, domain, name, method]) => {
  const provider = "AutoMovieArchetype" + name;
  return {
    caller: "internal/templates/" + file + ".ts",
    owner: "templates/" + domain + "/" + provider + ".ts#" + provider + "." + method,
  };
});

/** Bind the same source folders in the checkout and in isolated fault cases. */
function inspect(
  member: "archetypes" | "environments",
  files?: Record<string, string>,
  calls: readonly CommonCall[] = member === "archetypes" && !files ? commonArchetypeCalls : [],
): string[] {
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
      const reused = member === "archetypes" && !files ? [...breedCalls, ...compositionCalls] : [];
      return violations(project, src, new Set(folders.filter((name) => Object.hasOwn(layers, name))), calls, reused);
    } finally {
      snapshot.dispose();
    }
  } finally {
    api.close();
  }
}

/** Follow the binding selected from each barrel, including a value named by a type query. */
function violations(
  project: Project,
  src: string,
  unchecked: Set<string>,
  calls: readonly CommonCall[],
  reused: readonly Pick<CommonCall, "caller" | "owner">[],
): string[] {
  const checker = project.checker;
  const errors: string[] = [];
  const visited = new Set<number>();
  const delegates = new Set<number>();
  const implementations = new Map<number, number>();
  const operations = new Map<string, number>();
  const required = [...calls, ...reused];
  const callers = new Map(required.map(({ caller }) => [caller, new Set<number>()] as const));
  const internalCalls: { id: number; path: string }[] = [];
  const active = new Map<number, number>();
  const chain: string[] = [];

  function resolve(symbol: Symbol): Symbol {
    return symbol.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  }

  function relative(file: string): string {
    return path.relative(src, file).replaceAll("\\", "/");
  }

  function report(reason: string): void {
    errors.push(reason + ": " + chain.join(" -> "));
  }

  function references(node: ts.Node, self: Symbol, skip?: ts.Node): Symbol[] {
    const names: ts.Node[] = [];
    function collect(child: ts.Node): void {
      if (child === skip) return;
      if (ts.isIdentifier(child) || (ts.isStringLiteral(child) && ts.isElementAccessExpression(child.parent)))
        names.push(child);
      else child.forEachChild(collect);
    }
    node.forEachChild(collect);
    const result = new Map<number, Symbol>();
    const invoked = callers.size ? callers.get(relative(node.getSourceFile().fileName)) : undefined;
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
      if (invoked && ts.isPropertyAccessExpression(parent) && parent.name === name &&
        ts.isCallExpression(parent.parent) && parent.parent.expression === parent)
        invoked.add(target.id);
      if (target.id === self.id && !(ts.isCallExpression(parent) && parent.expression === name)) continue;
      if (target.flags & SymbolFlags.Module &&
        (ts.isPropertyAccessExpression(parent) || ts.isQualifiedName(parent))) continue;
      result.set(target.id, target);
    }
    return [...result.values()];
  }

  function computed(node: ts.Node): boolean {
    if (ts.isCallExpression(node) || ts.isNewExpression(node) || ts.isArrowFunction(node) ||
        ts.isFunctionExpression(node) || ts.isMethodDeclaration(node) || ts.isBinaryExpression(node))
      return true;
    let found = false;
    node.forEachChild((child) => { if (!found) found = computed(child); });
    return found;
  }

  function delegate(node: ts.FunctionDeclaration | ts.MethodDeclaration, layer: keyof typeof layers, id: number): void {
    const statements = node.body?.statements;
    const only = statements?.length === 1 ? statements[0] : undefined;
    const call = only && ts.isReturnStatement(only) ? only.expression : undefined;
    if (call && ts.isCallExpression(call) && call.arguments.length === node.parameters.length &&
      node.parameters.every((parameter, index) => !parameter.initializer &&
        ts.isIdentifier(parameter.name) && parameter.name.text === call.arguments[index]!.getText())) {
      const symbol = checker.getSymbolAtLocation(call.expression);
      const body = symbol && resolve(symbol);
      if (body && body.flags & SymbolFlags.Function) {
        delegates.add(body.id);
        implementations.set(id, body.id);
        visit(body, ["internal/" + layer]);
        return;
      }
    }
    report("Expected one delegated call");
  }

  function visit(target: Symbol, allowed?: string[]): void {
    for (const handle of target.declarations) {
      const node = handle.resolve();
      if (!node || ts.isSourceFile(node)) continue;
      if (!ts.isFunctionDeclaration(node) && !ts.isVariableDeclaration(node) &&
        !ts.isTypeAliasDeclaration(node) && !ts.isInterfaceDeclaration(node) &&
        !ts.isModuleDeclaration(node) && !ts.isClassDeclaration(node) && !ts.isMethodDeclaration(node)) continue;
      const file = relative(node.getSourceFile().fileName);
      if (allowed?.includes("interface") && file.startsWith("../../interface/")) continue;
      const folder = /^(?:internal\/)?(?:primitives|templates)(?=\/)/u.exec(file)?.[0];
      const layer = folder === "primitives" || folder === "templates" ? folder : undefined;
      const start = active.get(target.id);
      chain.push(file + "#" + target.name);
      if (!folder || (allowed && !allowed.includes(folder))) report("Forbidden dependency");
      else if (start !== undefined) {
        const loop = chain.slice(delegates.has(target.id) ? Math.max(0, start - 1) : start);
        if (target.flags & (SymbolFlags.Function | SymbolFlags.Method) &&
          loop.some((step) => step.startsWith("templates/"))) report("Template cycle");
        else if (target.flags & (SymbolFlags.Function | SymbolFlags.Method) &&
          loop.some((step) => step.startsWith("primitives/"))) report("Primitive cycle");
      } else if (!visited.has(target.id) && !ts.isModuleDeclaration(node)) {
        active.set(target.id, chain.length - 1);
        const next = layers[layer ?? (folder === "internal/templates" ? "templates" : "primitives")];
        if (layer && (ts.isFunctionDeclaration(node) || ts.isMethodDeclaration(node))) {
          // Overloads share a symbol. Check every signature and the unique
          // implementation before marking the symbol visited.
          const bodies: (ts.FunctionDeclaration | ts.MethodDeclaration)[] = [];
          for (const declaration of target.declarations) {
            const signature = declaration.resolve();
            if (!signature || !(ts.isFunctionDeclaration(signature) || ts.isMethodDeclaration(signature))) continue;
            for (const type of references(signature, target, signature.body)) visit(type, next);
            if (signature.body) bodies.push(signature);
          }
          if (bodies.length === 1) delegate(bodies[0]!, layer, target.id);
          else report("Expected one delegated call");
        } else if (layer && ts.isVariableDeclaration(node) &&
          (checker.getTypeOfSymbol(target).getCallSignatures().length > 0 ||
            (node.initializer && (ts.isArrowFunction(node.initializer) || ts.isFunctionExpression(node.initializer)))))
          report("Expected one delegated call");
        else {
          if (layer && ts.isVariableDeclaration(node) && node.initializer && computed(node.initializer))
            report("Computed public data");
          for (const reference of references(node, target)) {
            if (folder.startsWith("internal/") && (reference.flags & SymbolFlags.Function)) {
              const destination = reference.valueDeclaration?.resolve()?.getSourceFile();
              if (destination && relative(destination.fileName).startsWith(folder + "/"))
                internalCalls.push({
                  id: reference.id,
                  path: [...chain, relative(destination.fileName) + "#" + reference.name].join(" -> "),
                });
            }
            visit(reference, next);
          }
        }
        active.delete(target.id);
        visited.add(target.id);
      }
      chain.pop();
    }
  }

  const roots = new Set<number>();
  function start(symbol: Symbol): void {
    const target = resolve(symbol);
    if (roots.has(target.id)) return;
    roots.add(target.id);
    const source = target.valueDeclaration?.resolve()?.getSourceFile();
    if (!source || !/^(primitives|templates)\//u.test(relative(source.fileName))) return;
    if (target.flags & (SymbolFlags.Module | SymbolFlags.Class)) {
      for (const child of checker.getExportsOfModule(target)) {
        if (required.length && child.flags & SymbolFlags.Function)
          operations.set(relative(source.fileName) + "#" + target.name + "." + child.name, child.id);
        start(child);
      }
    } else if (target.flags & (SymbolFlags.Function | SymbolFlags.Method | SymbolFlags.Variable)) {
      if (!(target.flags & SymbolFlags.Variable) || checker.getTypeOfSymbol(target).getCallSignatures().length)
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
  for (const call of internalCalls)
    if (delegates.has(call.id)) errors.push("Private builder dependency: " + call.path);
  for (const { caller, owner } of required) {
    const operation = operations.get(owner);
    if (operation === undefined || !callers.get(caller)?.has(operation))
      errors.push("Missing public call: " + caller + " -> " + owner);
  }
  for (const { owner, original } of calls) {
    const added = operations.get(owner);
    const previous = operations.get(original);
    if (added === undefined || previous === undefined || !implementations.has(added) ||
      implementations.get(added) !== implementations.get(previous))
      errors.push("Different implementation: " + owner + " and " + original);
  }
  for (const folder of unchecked) errors.push("No public operation in " + folder);
  return errors;
}

const runner = {
  "templates/Runner.ts": 'import { build } from "../internal/templates/build"; export namespace Runner { export function make(x: number) { return build(x); } }',
  "internal/primitives/cart.ts": "export function declareCartPart(x: number) { return x; }",
  "other/Cart.ts": "export namespace AutoMovieArchetypeCart { export function part(x: number) { return x; } }",
};
const route = "templates/Runner.ts#make -> internal/templates/build.ts#build";

function build(source: string, other: Record<string, string> = {}): string[] {
  return inspect("archetypes", { ...runner, "internal/templates/build.ts": source, ...other });
}

test("refuses a template that reaches a private builder", () => {
  const direct = 'import { declareCartPart } from "../primitives/cart"; export function build(x: number) { return declareCartPart(x); }';
  assert.deepEqual(build(direct), ["Forbidden dependency: " + route + " -> internal/primitives/cart.ts#declareCartPart"]);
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
    "internal/templates/helper.ts": 'import { declareCartPart } from "../primitives/cart"; export function helper(x: number) { return declareCartPart(x); }',
  }), ["Forbidden dependency: " + route + " -> internal/templates/helper.ts#helper -> internal/primitives/cart.ts#declareCartPart"]);
});

test("follows a renamed builder through a namespace and a barrel", () => {
  assert.deepEqual(build('import * as kit from "../../barrel"; export function build(x: number) { return kit.other(x); }', {
    "barrel.ts": 'export { declareCartPart as other } from "./internal/primitives/cart";',
  }), ["Forbidden dependency: " + route + " -> internal/primitives/cart.ts#declareCartPart"]);
});

test("refuses a helper that reaches an unrelated subject folder", () => {
  const errors = build('import { helper } from "./helper"; export function build(x: number) { return helper(x); }', {
    "internal/templates/helper.ts": 'import { AutoMovieArchetypeCart } from "../../other/Cart"; export function helper(x: number) { return AutoMovieArchetypeCart.part(x); }',
  });
  assert.deepEqual(errors, ["Forbidden dependency: " + route + " -> internal/templates/helper.ts#helper -> other/Cart.ts#part"]);
});

test("a value in a type query cannot hide a private primitive", () => {
  const errors = build('import type { Fake } from "../../internal/primitives/Fake"; export function build(x: typeof Fake) { return x; }', {
    "internal/primitives/Fake.ts": "export const Fake = 1;",
  });
  assert.deepEqual(errors, ["Forbidden dependency: " + route + " -> internal/primitives/Fake.ts#Fake"]);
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

test("accepts selected primitive and template exports of a mixed barrel", () => {
  assert.deepEqual(build('import * as kit from "../../barrel"; export function build(x: number) { return kit.Part.leaf(kit.other(kit.grip(x))); }', {
    "barrel.ts": 'export * from "./primitives/Part"; export * from "./primitives/Grip"; export * from "./templates/Other";',
    "primitives/Part.ts": 'import { leafImpl } from "../internal/primitives/part"; export namespace Part { export function leaf(x: number) { return leafImpl(x); } }',
    "internal/primitives/part.ts": "export function leafImpl(x: number) { return x; }",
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
    "templates/Input.ts": 'import { declareCartPart } from "../internal/primitives/cart"; export type Input = ReturnType<typeof declareCartPart>;',
  });
  assert.deepEqual(errors, ["Forbidden dependency: templates/Runner.ts#make -> templates/Input.ts#Input -> internal/primitives/cart.ts#declareCartPart"]);
});

test("a common builder needs a bound call and the original implementation", () => {
  const caller = "internal/templates/build.ts";
  const owner = "templates/Leaf.ts#Leaf.part";
  const original = "templates/Runner.ts#Runner.part";
  function check(expression: string, body = "leaf"): string[] {
    return inspect("archetypes", {
      "templates/Runner.ts": `import { build } from "../internal/templates/build";
        import { leaf } from "../internal/templates/leaf";
        export namespace Runner {
          export function make(x: number) { return build(x); }
          export function part(x: number) { return leaf(x); }
        }`,
      "templates/Leaf.ts": `import { leaf, other } from "../internal/templates/leaf";
        export namespace Leaf { export function part(x: number) { return ${body}(x); } }`,
      "internal/templates/leaf.ts": "export function leaf(x: number) { return x; } export function other(x: number) { return x; }",
      [caller]: `import { Leaf as selected } from "../../templates/Leaf";
        export function build(x: number) { return ${expression}; }`,
    }, [{ caller, owner, original }]);
  }
  assert.deepEqual(check("selected.part(x)"), []);
  assert.deepEqual(check("selected.part && x"), ["Missing public call: " + caller + " -> " + owner]);
  assert.deepEqual(check("selected.part(x)", "other"), ["Different implementation: " + owner + " and " + original]);
});

test("checks every overload signature and exactly one forwarding implementation", () => {
  const check = (source: string) => build("export function build(x: number) { return x; }", {
    "templates/Runner.ts": 'import { build } from "../internal/templates/build"; ' +
      'import { declareCartPart } from "../internal/primitives/cart"; ' +
      "export function make(x: 1): number; " + source,
  });
  const forward = "export function make(x: number) { return build(x); }";
  assert.deepEqual(check("export function make(x: 2): number; " + forward), []);
  assert.deepEqual(check("export function make(x: ReturnType<typeof declareCartPart>): number; " + forward),
    ["Forbidden dependency: templates/Runner.ts#make -> internal/primitives/cart.ts#declareCartPart"]);
  for (const body of ["", forward + forward, "export function make(x: number) { return build(x + 1); }",
    "export function make(x = 1) { return build(x); }"])
    assert.deepEqual(check(body), ["Expected one delegated call: templates/Runner.ts#make"]);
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
    "templates/index.ts": 'export * from "./Runner"; export * from "../other/Cart";',
    "other/Cart.ts": 'import { declareCartPart } from "../internal/primitives/cart"; export function cart(x: number) { return declareCartPart(x); }',
  }), []);
});

test("does not let a public template reach a private builder directly", () => {
  assert.deepEqual(inspect("archetypes", {
    "templates/Runner.ts": 'import { declareCartPart } from "../internal/primitives/cart"; export function make(x: number) { return declareCartPart(x); }',
    "internal/primitives/cart.ts": "export function declareCartPart(x: number) { return x; }",
  }), ["Forbidden dependency: templates/Runner.ts#make -> internal/primitives/cart.ts#declareCartPart"]);
});

test("checks own-slug and cross-slug internal template helpers", () => {
  assert.deepEqual(build('import { other } from "../../templates/Other"; export function build(x: number) { return other(x); }', {
    "templates/Other.ts": 'import { own } from "../internal/templates/other/own"; export function other(x: number) { return own(x); }',
    "internal/templates/other/own.ts": 'import { cross } from "../cart/cross"; export function own(x: number) { return cross(x); }',
    "internal/templates/cart/cross.ts": 'import { declareCartPart } from "../../primitives/cart"; export function cross(x: number) { return declareCartPart(x); }',
  }), ["Forbidden dependency: templates/Other.ts#other -> internal/templates/other/own.ts#own -> internal/templates/cart/cross.ts#cross -> internal/primitives/cart.ts#declareCartPart"]);
});

test("rejects a declaration hidden by destructuring a barrel", () => {
  assert.deepEqual(build('import * as kit from "../../barrel"; export function build(x: number) { const { make } = kit; return make(x); }', {
    "barrel.ts": 'export { declareCartPart as make } from "./internal/primitives/cart";',
  }), ["Forbidden dependency: " + route + " -> internal/primitives/cart.ts#declareCartPart"]);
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

test("checks public data dependencies separately from callable delegation", () => {
  assert.deepEqual(build("export function build(x: number) { return x; }", {
    "templates/Options.ts": "export const KINDS = ['left', 'right'] as const;",
  }), []);
  const bad = build("export function build(x: number) { return x; }", {
    "templates/Options.ts": 'import { declareCartPart } from "../internal/primitives/cart"; export const KINDS = [declareCartPart(1)];',
  });
  assert.ok(bad.includes("Forbidden dependency: templates/Options.ts#KINDS -> internal/primitives/cart.ts#declareCartPart"));
});

test("a cycle of two primitive delegates cannot escape the template cycle guard", () => {
  const errors = inspect("archetypes", {
    "primitives/A.ts": 'import { first } from "../internal/primitives/first"; export function a(x: number) { return first(x); }',
    "primitives/B.ts": 'import { second } from "../internal/primitives/second"; export function b(x: number) { return second(x); }',
    "internal/primitives/first.ts": 'import { b } from "../../primitives/B"; export function first(x: number) { return b(x); }',
    "internal/primitives/second.ts": 'import { a } from "../../primitives/A"; export function second(x: number) { return a(x); }',
  });
  assert.ok(errors.some((message) => message.startsWith("Primitive cycle: ") &&
    message.includes("primitives/A.ts#a") && message.includes("primitives/B.ts#b")));
});

test("rejects a private sibling delegate even inside the same layer", () => {
  const errors = build('import { other } from "./other"; export function build(x: number) { return other(x); }', {
    "templates/Other.ts": 'import { other } from "../internal/templates/other"; export function make(x: number) { return other(x); }',
    "internal/templates/other.ts": "export function other(x: number) { return x; }",
  });
  assert.deepEqual(errors, ["Private builder dependency: " + route + " -> internal/templates/other.ts#other"]);
});

test("data alone cannot stand for public operations or hide a calculation", () => {
  assert.deepEqual(inspect("archetypes", { "primitives/Data.ts": "export const value = 1;" }),
    ["No public operation in primitives"]);
  assert.deepEqual(build("export function build(x: number) { return x; }", {
    "templates/Data.ts": "export const value = 2 * 3;",
  }), ["Computed public data: templates/Data.ts#value"]);
});

test("a directly recursive delegate is a cycle", () => {
  const errors = build("export function build(x: number): number { return build(x); }");
  assert.ok(errors.some((line) => line.includes("internal/templates/build.ts#build -> internal/templates/build.ts#build")));
});
