import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

import { COMPOSITION_BUILDERS } from "../../../internal/test/foundations/COMPOSITION_BUILDERS";
import { COMMON_BUILDERS } from "../../../internal/test/foundations/COMMON_BUILDERS";
import { STANDALONE_BUILDERS } from "../../../internal/test/foundations/STANDALONE_BUILDERS";
import { NON_BUILDER_MODULES } from "../../../internal/test/foundations/ROOT_IDENTITIES";
import { GARMENT_MODULES, REPLACEMENT_FIXTURES } from "./replacement/ledger";
import { CURRENT_PROVIDERS } from "./replacement/currentProviders";
import { DEFAULT_PRODUCTS } from "./replacement/defaultProducts";
import { EQUIPMENT_VARIANTS } from "./replacement/equipmentVariants";
import { PLACE_VARIANTS } from "./replacement/placeVariants";
import { PROP_VARIANTS } from "./replacement/propVariants";
import { PUBLIC_PLACES } from "./replacement/publicPlaces";
import { MECHANISM_OPERATIONS } from "./replacement/mechanismOperations";
import { WHEEL_OPERATIONS } from "./replacement/wheelOperations";
import { ASSEMBLY_OPERATIONS } from "./replacement/assemblyOperations";
import { MEDIA_OPERATIONS } from "./replacement/mediaOperations";
import { PHYSICS_OPERATIONS } from "./replacement/physicsOperations";
import { SHAPE_OPERATIONS } from "./replacement/shapeOperations";
import { SKETCH_OPERATIONS } from "./replacement/sketchOperations";
import { SUBJECT_OPERATIONS } from "./replacement/subjectOperations";

interface ICall {
  readonly module: string;
  readonly exportName: string;
  readonly method: string | null;
  readonly variants: readonly string[];
}
interface IEntry extends ICall {
  readonly target: string | null;
  readonly classification: string;
  readonly package: string;
}

const records = __dirname;
const supplement = JSON.parse(fs.readFileSync(path.join(records, "replacement/currentCalls.json"), "utf8")) as {
  missingModules: { module: string; exportName: string; methods: (string | null)[] }[];
  corrections: (Pick<ICall, "module" | "exportName" | "method"> & {
    target: string;
    current: Pick<ICall, "module" | "exportName" | "method">;
  })[];
};
const inventory = JSON.parse(fs.readFileSync(path.join(records, "archetypeInventory.json"), "utf8")) as IEntry[];
const baseline = JSON.parse(fs.readFileSync(path.join(records, "archetypeBaseline.json"), "utf8")) as {
  readonly commit: string;
  readonly calls: readonly ICall[];
};

function near(actual: number, expected: number, what: string): void {
  assert.ok(
    Math.abs(actual - expected) <= 8 * Number.EPSILON * Math.max(1, Math.abs(expected)),
    `${what}: ${actual} != ${expected}`,
  );
}

test("the four typed consumers keep their null methods separately from quadruped declarations", () => {
  const typed = inventory.filter((row) => row.package === "archetypes" && row.method === null &&
    row.classification !== "retired" && /^(primitives|templates)\//.test(row.module));
  assert.deepEqual(typed.map(({ target }) => target).sort(), [
    "AC12:IAutoMovieArchetypeSolid", "AC12:SoundAbsorption", "AC12:Units",
    "AC34:QuadrupedBody", "AC34:QuadrupedEars", "AC34:QuadrupedEquipment", "AC34:QuadrupedLead",
    "AC36:UmbrellaRunner",
  ]);
  for (const row of typed) {
    assert.equal(row.module.split("/").at(-1), row.exportName + ".ts");
    assert.deepEqual(row.variants, ["default"]);
  }
});

type PublicFixture = readonly [string, string, string | null, string, () => void];
const publicFixtures: readonly PublicFixture[] = [
  ...MECHANISM_OPERATIONS,
  ...WHEEL_OPERATIONS,
  ...ASSEMBLY_OPERATIONS,
  ...MEDIA_OPERATIONS,
  ...PHYSICS_OPERATIONS,
  ...SHAPE_OPERATIONS,
  ...SKETCH_OPERATIONS,
  ...SUBJECT_OPERATIONS,
  ...CURRENT_PROVIDERS, ...DEFAULT_PRODUCTS, ...PUBLIC_PLACES, ...PLACE_VARIANTS, ...PROP_VARIANTS, ...EQUIPMENT_VARIANTS,
];

function providerIdentity([target, name, method, variant]: typeof publicFixtures[number]) {
  const exportName = name === "IAutoMovieArchetypeSolid" ? name : "AutoMovieArchetype" + name;
  const rows = inventory.filter((row) => row.target === target && row.exportName === exportName &&
    row.method === method && row.classification !== "retired" && /^(templates|primitives)\//.test(row.module));
  assert.equal(rows.length, 1, target);
  assert.ok(rows[0]!.variants.includes(variant), target);
  return { module: rows[0]!.module, exportName, method };
}

test("historical operations resolve to their named public providers", () => {
  assert.equal(supplement.corrections.length, 16);
  assert.equal(new Set(supplement.corrections.map((entry) => entry.target)).size, 16);
  for (const { module, exportName, method, target, current } of supplement.corrections) {
    const old = inventory.filter((row) => row.module === module && row.exportName === exportName &&
      row.method === method && row.target === target && row.classification !== "retired");
    assert.equal(old.length, 1, target);
    const fixture = CURRENT_PROVIDERS.find(([id]) => id === target);
    assert.ok(fixture, target);
    assert.deepEqual(current, providerIdentity(fixture), target);
  }
});

for (const fixture of publicFixtures)
  test("replacement public operation " + fixture[0], () => {
    providerIdentity(fixture);
    fixture[4]();
  });

test("accounts for the migration records, garment history and every implemented executable fixture", () => {
  const key = (call: ICall) => JSON.stringify([call.module, call.exportName, call.method]);
  const originals = new Set(baseline.calls.map(key));
  assert.equal(baseline.commit, "b889fb0634907c8bdd89702b0487e532a4f14909");
  assert.equal(baseline.calls.length, 519);
  assert.equal(originals.size, 519);
  assert.equal(new Set(baseline.calls.map((call) => call.module)).size, 482);
  assert.equal(inventory.length, 1624);
  const indexed = new Map(inventory.map((row) => [key(row), row]));
  for (const call of baseline.calls) {
    const entry = indexed.get(key(call));
    assert.ok(entry, key(call));
    for (const variant of call.variants) assert.ok(entry.variants.includes(variant), key(call));
  }
  const archetypeRows = inventory.filter((row) =>
    row.package === "archetypes" && row.classification !== "retired" && row.target !== null);
  assert.equal(archetypeRows.length, 1128);
  assert.equal(archetypeRows.filter((row) => row.module.startsWith("models/")).length, 496);
  assert.equal(archetypeRows.filter((row) => row.module.startsWith("templates/") || row.module.startsWith("primitives/")).length, 631);
  assert.equal(new Set(archetypeRows.map((row) => row.target)).size, 603);
  const originalRows = archetypeRows.filter((row) => originals.has(key(row)));
  const currentRows = archetypeRows.filter((row) => !originals.has(key(row)));
  assert.equal(originalRows.length, 497);
  assert.equal(currentRows.length, 631);
  const car = inventory.filter((row) => row.exportName === "AutoMovieArchetypeCoasterCar");
  assert.deepEqual(car.map(({ method, target, variants, classification }) =>
    [method, target, variants, classification]), [
    ["create", null, ["default", "restraint=true"], "retired"],
    ["part", "AC39:CoasterCar.part", ["default", "restraint=true"], "replaced"],
  ]);
  const variants = (rows: readonly IEntry[]) => new Set(rows.flatMap((row) =>
    row.variants.map((variant) => `${row.target}#${variant}`)));
  const originalVariants = variants(originalRows);
  const currentVariants = variants(currentRows);
  assert.equal(originalVariants.size, 1330);
  assert.equal(currentVariants.size, 1959);
  assert.equal(originalRows.reduce((sum, row) => sum + row.variants.length, 0), 1336);
  const originalOnly = [...originalVariants].filter((pair) => !currentVariants.has(pair));
  const currentOnly = [...currentVariants].filter((pair) => !originalVariants.has(pair));
  const shared = [...originalVariants].filter((pair) => currentVariants.has(pair));
  assert.equal(originalOnly.length, 211, "211 original-only target/variant pairs must be accounted for");
  assert.equal(currentOnly.length, 840);
  assert.equal(shared.length, 1119);

  // Garment history was excluded from the migration records: list and count every public module.
  assert.equal(GARMENT_MODULES.length, 19);
  assert.equal(GARMENT_MODULES.filter((module) => module.startsWith("primitives/garment/")).length, 8);
  assert.equal(GARMENT_MODULES.filter((module) => module.startsWith("templates/garments/")).length, 11);
  for (const module of GARMENT_MODULES) {
    assert.ok(fs.existsSync(path.resolve(__dirname, "../../..", module)), `missing garment module ${module}`);
    assert.equal(inventory.some((row) => row.module === module), false, `garment module in inventory: ${module}`);
  }

  // Every public builder module is either inventoried or explicitly listed as absent.
  const allModules: string[] = [];
  for (const root of ["primitives", "templates"]) {
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.isFile() && entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts") && entry.name !== "index.ts")
          allModules.push(path.relative(path.resolve(__dirname, "../../.."), full).replaceAll("\\", "/"));
      }
    };
    walk(path.resolve(__dirname, "../../..", root));
  }
  assert.equal(allModules.length, 580);
  const standalone = allModules.filter((file) => Object.hasOwn(STANDALONE_BUILDERS, file));
  assert.deepEqual(standalone.sort(), Object.keys(STANDALONE_BUILDERS).sort());
  assert.equal(standalone.length, 2);
  assert.equal(standalone.filter((file) => inventory.some((row) => row.module === file)).length, 0);
  const beforeStandalone = allModules.filter((file) => !Object.hasOwn(STANDALONE_BUILDERS, file));
  assert.equal(beforeStandalone.length, 578);
  const composition = beforeStandalone.filter((file) => Object.hasOwn(COMPOSITION_BUILDERS, file));
  assert.deepEqual(composition.sort(), Object.keys(COMPOSITION_BUILDERS).sort());
  assert.equal(composition.length, 4);
  assert.equal(composition.filter((file) => inventory.some((row) => row.module === file)).length, 0);
  assert.equal(allModules.filter((file) => !inventory.some((row) => row.module === file)).length, 65);
  const earlier = beforeStandalone.filter((file) => !Object.hasOwn(COMPOSITION_BUILDERS, file));
  assert.equal(earlier.length, 574);
  const added = earlier.filter((file) => Object.hasOwn(COMMON_BUILDERS, file));
  assert.deepEqual(added.sort(), Object.keys(COMMON_BUILDERS).sort());
  assert.equal(added.length, 16);
  assert.equal(added.filter((file) => inventory.some((row) => row.module === file)).length, 0);
  assert.equal(earlier.filter((file) => !inventory.some((row) => row.module === file)).length, 59);
  const publicModules = earlier.filter((file) => !Object.hasOwn(COMMON_BUILDERS, file));
  const builderModules = publicModules.filter((module) => !(NON_BUILDER_MODULES as readonly string[]).includes(module));
  assert.equal(publicModules.length, 558);
  assert.equal(builderModules.length, 552);
  assert.equal(publicModules.filter((module) => !inventory.some((row) => row.module === module)).length, 43);
  const absent = builderModules.filter((module) => !inventory.some((row) => row.module === module));
  assert.equal(absent.length, 41);
  assert.deepEqual(supplement.missingModules.map(({ module }) => module).sort(),
    publicModules.filter((module) => !inventory.some((row) => row.module === module)).sort());
  assert.deepEqual(supplement.missingModules.filter(({ methods }) => methods.some((name) => name !== null))
    .map(({ module }) => module).sort(), absent.sort());

  assert.ok(REPLACEMENT_FIXTURES.length > 0, "the replacement ledger must not be empty");
  const ids = new Set<string>();
  const executionIds = new Set<string>();
  const coveredTargets = new Set<string>();
  for (const fixture of REPLACEMENT_FIXTURES) {
    assert.equal(ids.has(fixture.id), false, `duplicate fixture ${fixture.id}`);
    ids.add(fixture.id);
    assert.ok(fixture.criteria.length > 0, fixture.id);
    if (fixture.seed !== null) assert.ok(Number.isFinite(fixture.seed), fixture.id);
    const current = inventory.find((row) =>
      row.module === fixture.currentCall.module &&
      row.exportName === fixture.currentCall.exportName &&
      row.method === fixture.currentCall.method);
    if (fixture.target === null) {
      assert.equal(current, undefined, `${fixture.id}: unexpected inventory call`);
      assert.equal(fixture.variant, null, fixture.id);
      const source = path.resolve(__dirname, "../../..", fixture.currentCall.module);
      assert.ok(fs.existsSync(source), `${fixture.id}: missing public module`);
      assert.ok(fs.readFileSync(source, "utf8").includes(`export function ${fixture.currentCall.method}`), fixture.id);
    } else {
      assert.ok(current, `${fixture.id}: missing current call`);
      assert.notEqual(current.classification, "retired", `${fixture.id}: current call is retired`);
      assert.equal(current.target, fixture.target, `${fixture.id}: current target`);
      assert.ok(fixture.variant !== null && current.variants.includes(fixture.variant),
        `${fixture.id}: current variant ${fixture.variant}`);
      coveredTargets.add(fixture.target);
    }
    if (fixture.originalCall !== null) {
      const original = inventory.find((row) =>
        row.module === fixture.originalCall!.module &&
        row.exportName === fixture.originalCall!.exportName &&
        row.method === fixture.originalCall!.method);
      assert.ok(original, `${fixture.id}: missing original call`);
      assert.equal(original.target, fixture.target);
      assert.notEqual(original.classification, "retired");
      assert.ok(fixture.originalVariant !== null && original.variants.includes(fixture.originalVariant),
        `${fixture.id}: original variant ${fixture.originalVariant}`);
      const baselineCall = baseline.calls.find((call) =>
        call.module === fixture.originalCall!.module &&
        call.exportName === fixture.originalCall!.exportName &&
        call.method === fixture.originalCall!.method);
      assert.ok(baselineCall, `${fixture.id}: original call not in baseline`);
      assert.ok(baselineCall.variants.includes(fixture.originalVariant!));
    } else {
      assert.equal(fixture.originalVariant, null, fixture.id);
    }

    const valid = fixture.run(false);
    assert.equal(valid.executionId, `${fixture.id}:valid`);
    assert.equal(executionIds.has(valid.executionId), false, `duplicate execution ${valid.executionId}`);
    executionIds.add(valid.executionId);
    assert.deepEqual(valid.errors, [], `${fixture.id} valid errors`);
    assert.ok(valid.solids >= (fixture.valid.expected.minSolids ?? 1), `${fixture.id} valid solids`);
    assert.ok(valid.solidGroups.length >= (fixture.valid.expected.minSolids ?? 1), `${fixture.id} nonempty solid groups`);
    if (fixture.target === "AC39:CoasterCar.part") {
      const groups = valid.solidGroups;
      const required = ["wheelFrontLeft", "wheelFrontRight", "wheelRearLeft", "wheelRearRight", "floor", "chassis"];
      const found = required.map((name) => groups.find((id) => id.split(":").includes(name)));
      assert.ok(found.every((id) => id !== undefined), JSON.stringify(groups));
      assert.equal(new Set(found).size, required.length);
    }
    if (fixture.valid.expected.mass !== undefined)
      near(valid.mass ?? Number.NaN, fixture.valid.expected.mass, `${fixture.id} valid mass`);
    if (fixture.valid.expected.width !== undefined)
      near(valid.size?.x ?? Number.NaN, fixture.valid.expected.width, `${fixture.id} valid width`);
    if (fixture.valid.expected.height !== undefined)
      near(valid.size?.y ?? Number.NaN, fixture.valid.expected.height, `${fixture.id} valid height`);
    if (fixture.valid.expected.depth !== undefined)
      near(valid.size?.z ?? Number.NaN, fixture.valid.expected.depth, `${fixture.id} valid depth`);

    if (fixture.faulty !== undefined) {
      const faulty = fixture.run(true);
      assert.equal(faulty.executionId, `${fixture.id}:faulty`);
      assert.equal(executionIds.has(faulty.executionId), false, `duplicate execution ${faulty.executionId}`);
      executionIds.add(faulty.executionId);
      assert.ok(faulty.errors.length > 0, `${fixture.id}: faulty case must report a finding`);
      const expected = fixture.faulty.expectedFinding;
      assert.ok(faulty.errors.some((finding) =>
        finding.kind === expected.kind &&
        (expected.pathIncludes === undefined || finding.path.includes(expected.pathIncludes)) &&
        (expected.value === undefined || Object.is(finding.value, expected.value))),
      `${fixture.id}: expected ${JSON.stringify(expected)} in ${JSON.stringify(faulty.errors)}`);
    }
  }

  for (const fixture of publicFixtures) {
    providerIdentity(fixture);
    fixture[4]();
    coveredTargets.add(fixture[0]);
  }

  // Fail on omissions: every non-retired target must have an executable fixture.
  assert.deepEqual(
    [...new Set(archetypeRows.map((row) => row.target!))].filter((target) => !coveredTargets.has(target)).length,
    0,
    "uncovered non-retired targets remain",
  );
});
