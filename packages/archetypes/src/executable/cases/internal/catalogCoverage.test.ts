import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartSpace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart as Part } from "../../../models/core/AutoMovieArchetypePart";
import { AutoMovieArchetypeGurney as Gurney } from "../../../models/furniture/AutoMovieArchetypeGurney";
import { AutoMovieArchetypeRickshaw as Rickshaw } from "../../../models/vehicles/land/AutoMovieArchetypeRickshaw";
import type { IArchetypeMigrationFixture } from "../IArchetypeMigrationFixture";
import { archetypeMigrationFixtures } from "../archetypeMigrationFixtures";
import { GARMENT_ROUTES } from "./GARMENT_ROUTES";
import type { IArchetypeCatalogCoverageReport } from "./IArchetypeCatalogCoverageReport";
import type { IArchetypeMigrationDestination } from "./IArchetypeMigrationDestination";
import type { IArchetypeMigrationEntry } from "./IArchetypeMigrationEntry";
import type { IArchetypePublishedExport } from "./IArchetypePublishedExport";
import type { IArchetypePublishedGraph } from "./IArchetypePublishedGraph";
import type { IArchetypeSources } from "./IArchetypeSources";
import { checkPartDetailCoverage } from "./checkPartDetailCoverage";
import { compareArchetypeCatalogCoverage } from "./compareArchetypeCatalogCoverage";
import { compareDrawnDetail } from "./compareDrawnDetail";
import { createArchetypeReach } from "./createArchetypeReach";
import { createSourceLoader } from "./createSourceLoader";
import { discoverPublishedArchetypes } from "./discoverPublishedArchetypes";
import { indexArchetypeReaders } from "./indexArchetypeReaders";
import { subjectRoutes } from "./subjectRoutes";
import { readArchetypeMigration } from "./readArchetypeMigration";
import { readArchetypeSources } from "./readArchetypeSources";

const READERS: readonly string[] = [
  "packages/archetypes/src",
  "packages/cli/scaffold",
  "packages/cli/src",
  "packages/human/src",
  "packages/motions/src",
  "packages/physics/src",
  "packages/render/src",
  "test/src",
  "website/scripts",
  "website/src",
];

const WHEEL_HUB_KEY: string =
  "models/vehicles/land/AutoMovieArchetypeWheelHub.ts#AutoMovieArchetypeWheelHub.create";
const WHEEL_SERVICE_HUB_KEY: string =
  "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.createHub";
const WHEEL_HUB_BUILDER: string =
  "internal/wheel-service/createWheelServiceHub.ts#createWheelServiceHub";
const WHEEL_HUB_PART_KEY: string =
  "models/vehicles/land/AutoMovieArchetypeWheelHub.ts#AutoMovieArchetypeWheelHub.part";
const WHEEL_SERVICE_PART_HUB_KEY: string =
  "models/vehicles/land/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partHub";
const WHEEL_HUB_PART_BUILDER: string =
  "internal/part-templates/wheel-service/declareServiceHubPart.ts#declareServiceHubPart";

let cachedSources: IArchetypeSources | undefined;
let cachedGraph: IArchetypePublishedGraph | undefined;

function getPublishedGraph(): {
  readonly sources: IArchetypeSources;
  readonly graph: IArchetypePublishedGraph;
} {
  if (cachedSources === undefined || cachedGraph === undefined) {
    cachedSources = readArchetypeSources(READERS);
    cachedGraph = discoverPublishedArchetypes(cachedSources);
  }
  return { sources: cachedSources, graph: cachedGraph };
}

function keyOf(call: {
  readonly module: string;
  readonly exportName: string;
  readonly method: string | null;
}): string {
  return `${call.module}#${call.exportName}${call.method === null ? "" : `.${call.method}`}`;
}

function order(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Public controls can forward qualified child joints or operate a rig channel. */
function assertFixtureBindings(
  fixture: IArchetypeMigrationFixture,
  part: IAutoMoviePartAssembly,
  joints: readonly string[],
): void {
  const controls = fixture.expectedControls;
  assert.ok(controls, fixture.id);
  const channels = new Set(fixture.channels);
  const owner = fixture.controlOwner;
  const target = owner === undefined ? part : part.uses[owner]?.part;
  assert.ok(target?.type === "assembly", fixture.id);
  const physical = controls.filter((name) => !channels.has(name));
  assert.deepEqual(
    [...joints].sort(order),
    physical.map((name) => owner === undefined ? name : `${owner}:${name}`).sort(order),
    `Physical joints of ${fixture.id}`,
  );
  for (const name of controls) {
    if (owner !== undefined)
      assert.deepEqual(part.controls?.[name], { use: owner, name }, `${fixture.id}.${name}`);
    assert.deepEqual(
      target.controls?.[name],
      channels.has(name) ? { channel: name } : { joint: name },
      `Binding of ${fixture.id}.${name}`,
    );
  }
}

/** A box whose high detail is one turned piece that reaches every side of it. */
function turnedBox(): IAutoMoviePart {
  return Part.leaf({
    element: {
      shape: { type: "box", width: 0.2, height: 0.1, depth: 0.2 },
      weight: { type: "density", kgPerM3: 500 },
      color: "#997733",
    },
    ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "base" } },
    drawing: {
      type: "revolve",
      profile: [
        { x: 0.08, y: -0.05 },
        { x: 0.1, y: 0 },
        { x: 0.08, y: 0.05 },
      ],
    },
  });
}

describe("archetype catalog migration coverage", (): void => {
  test("Isolate failed registrations and compare physical detail by keyed membership", () => {
    // One session holds all hundred.
    const report = checkPartDetailCoverage(Array.from({ length: 100 }, (_, index) => ({
      key: `case${index}`,
      owner: "AC36" as const,
      target: "AC36:Box",
      // A Date cannot be a field of a registered plain declaration.
      build: () => index === 41 ? { ...turnedBox(), stamp: new Date(0) } : turnedBox(),
    })));
    assert.equal(report.checked, 100);
    assert.deepEqual(report.findings.map(({ kind, key }) => ({ kind, key })), [
      { kind: "compile-error", key: "case41" },
    ]);
    assert.equal(report.differing, 99);

    const compiler = new AutoMovieCompiler();
    try {
      const read = (detail: "low" | "high"): IAutoMovieModel => {
        requireArchetypeFixture(
          compiler.parts.replace([Part.model("box", Part.use(turnedBox(), { detail }))]),
        );
        return requireArchetypeFixture(compiler.parts.appearance("box"));
      };
      const [low, high] = [read("low"), read("high")];
      const plain = requireArchetypeFixture(compiler.model.product(
        { type: "reference", target: "part-model", id: "box" }, { type: "restExtent" },
      ));
      const judge = (drawn: IAutoMovieModel): readonly string[] => [...new Set(
        compareDrawnDetail({ plain, low, high: drawn, joined: () => false }).map(({ kind }) => kind),
      )];
      assert.deepEqual(judge(high), []);

      assert.ok(high.materials.length > 0);
      const invisible = high.materials.map((material) => ({ ...material, opacity: 0 }));
      assert.deepEqual(judge({ ...high, materials: invisible }), ["extent-mismatch"]);

      const renamed = high.parts.map((piece) => ({ ...piece, id: `${piece.id}-other` }));
      assert.deepEqual(judge({ ...high, parts: renamed }), ["pieces-mismatch"]);

      // Each side lies 10 mm too far along X, where 6 mm are allowed.
      const distorted = high.parts.map((piece) => {
        assert.ok(piece.geometry.type === "mesh");
        const { mesh } = piece.geometry;
        const positions = Float32Array.from(mesh.positions, (n, i) => (i % 3 === 0 ? 1.1 * n : n));
        return { ...piece, geometry: { ...piece.geometry, mesh: { ...mesh, positions } } };
      });
      assert.deepEqual(judge({ ...high, parts: distorted }), ["extent-mismatch"]);
    } finally {
      compiler.close();
    }
  });

  test("links each later migration to its published subjects and their callers", () => {
    const routes = subjectRoutes(readArchetypeMigration().inventory);
    // The accordion boards, lute body and rotary fan are template examples.
    // The folding hand fan has no rotor and the rowing machine owns its fan.
    for (const [issue, template, names] of [
      [9015, "Drive", ["Bicycle", "RowingMachine", "Umbrella"]],
      [9016, "Skin", ["Shrub", "Tent"]],
      [9017, "Growth", ["Fish", "Flower", "Jellyfish", "Squid", "Tree"]],
      [9018, "Shell", ["Cello", "Violin"]],
      [9019, "Leaves", ["Door", "Panel", "Window"]],
      [9020, "Rotor", ["WheelModule"]],
      [9021, "KeyField", ["KeyBank", "UprightPiano"]],
    ] as const) {
      const group = routes.filter((row) => row.template === template);
      assert.deepEqual(
        group.map((row) => row.id.split("#")[1]).sort(),
        names.map((name) => "AutoMovieArchetype" + name),
        template,
      );
      assert.ok(group.every((row) => row.findings.includes(issue) && row.action === "merge"));
    }
    const piano = routes.find((row) => row.id.endsWith("#AutoMovieArchetypeUprightPiano"));
    assert.ok(piano);
    assert.deepEqual([...piano.calls].sort(), ["create", "part"]);
    assert.ok(piano.sizes.includes("gap") && piano.sizes.includes("white"));
    assert.ok(piano.consumers.includes("packages/motions/src/executable/cases/staged/keyboardCases.ts"));
  });

  test("rejects a lost alias, a wrong child target and an unexposed physical joint", () => {
    const wheel = archetypeMigrationFixtures.find((fixture) => fixture.id === "wheel-module-composed");
    assert.ok(wheel);
    const part = wheel.create() as IAutoMoviePartAssembly;
    const joints = ["hub:spin"];
    assertFixtureBindings(wheel, part, joints);
    assert.throws(() => assertFixtureBindings(wheel, { ...part, controls: {} }, joints), /wheel-module-composed.spin/);
    assert.throws(() => assertFixtureBindings(wheel, {
      ...part,
      controls: { spin: Part.ref("wheel", "spin") },
    }, joints), /wheel-module-composed.spin/);
    assert.throws(() => assertFixtureBindings(wheel, part, [...joints, "wheel:spin"]), /Physical joints/);
  });

  test.each(READERS.filter((folder) => !folder.startsWith("packages/archetypes/")))(
    "records each reader in %s on the exact method including grouped exports",
    (folder) => {
      const { inventory } = readArchetypeMigration();
      const names = new Set(inventory.map(({ exportName }) => exportName));
      const readers = indexArchetypeReaders(readArchetypeSources([folder]).readers, names);
      const owner = folder.startsWith("packages/") ? folder.split("/")[1]! : folder.split("/")[0]!;
      const missing: string[] = [];
      for (const { exportName, method, uses } of inventory) {
        if (method === null) continue;
        for (const path of readers(exportName, method))
          if (!uses[owner]?.includes(path)) missing.push(`${exportName}.${method} ${path}`);
      }
      assert.equal(missing.length, 0, missing.join("\n"));
    },
  );

  test("detects an omitted grouped export and missing variant", (): void => {
    const { graph } = getPublishedGraph();
    const { baseline, inventory, destinations } = readArchetypeMigration();

    const intact: IArchetypeCatalogCoverageReport =
      compareArchetypeCatalogCoverage({
        graph,
        baseline,
        inventory,
        destinations,
        fixtures: archetypeMigrationFixtures,
      });
    assert.deepEqual(intact.findings, []);

    const omittedGroupedInventory: readonly IArchetypeMigrationEntry[] =
      inventory.filter(
        (entry: IArchetypeMigrationEntry): boolean =>
          keyOf(entry) !== WHEEL_SERVICE_HUB_KEY,
      );
    assert.equal(omittedGroupedInventory.length, inventory.length - 1);

    const missingVariantTarget: string = "AC37:Walker";
    const missingVariant: string = "variant=rollator";
    const reducedDestinations: readonly IArchetypeMigrationDestination[] =
      destinations.map(
        (
          destination: IArchetypeMigrationDestination,
        ): IArchetypeMigrationDestination =>
          destination.target === missingVariantTarget
            ? {
                ...destination,
                variants: destination.variants.filter(
                  (variant: string): boolean => variant !== missingVariant,
                ),
              }
            : destination,
      );

    const report: IArchetypeCatalogCoverageReport =
      compareArchetypeCatalogCoverage({
        graph,
        baseline,
        inventory: omittedGroupedInventory,
        destinations: reducedDestinations,
        fixtures: archetypeMigrationFixtures,
      });

    const groupedGaps = [
      {
        kind: "missing-variant",
        subject: missingVariantTarget,
        detail: missingVariant,
      },
      {
        kind: "omitted-export",
        subject: WHEEL_SERVICE_HUB_KEY,
        detail: null,
      },
    ];
    // The grouped partHub reader still serves motions after createHub disappears.
    assert.deepEqual(report.findings, groupedGaps);
    const path = "packages/motions/src/executable/cases/staged/utensilCases.ts";
    const partHub = graph.entries.find((call) => keyOf(call) === WHEEL_SERVICE_PART_HUB_KEY);
    assert.ok(partHub?.uses["motions"]?.includes(path));
    const withoutReader = inventory.map((entry) =>
      keyOf(entry) === WHEEL_SERVICE_PART_HUB_KEY ? { ...entry, uses: {} } : entry,
    );
    const omitted = compareArchetypeCatalogCoverage({
      graph, baseline, inventory: withoutReader, destinations, fixtures: archetypeMigrationFixtures,
    });
    assert.deepEqual(omitted.findings, [
      { kind: "omitted-use", subject: WHEEL_SERVICE_PART_HUB_KEY, detail: path },
    ]);

    // Remove the actual reader as well as the old call to leave motions unclaimed.
    const unclaimed = compareArchetypeCatalogCoverage({
      graph: {
        entries: graph.entries.map((call) =>
          keyOf(call) === WHEEL_SERVICE_PART_HUB_KEY ? { ...call, uses: {} } : call,
        ),
      },
      baseline,
      inventory: withoutReader.filter((entry) => keyOf(entry) !== WHEEL_SERVICE_HUB_KEY),
      destinations: reducedDestinations,
      fixtures: archetypeMigrationFixtures,
    });
    assert.deepEqual(unclaimed.findings, [
      ...groupedGaps,
      {
        kind: "unclaimed-use",
        subject: "AC31:WheelHub",
        detail: "motions",
      },
    ]);
  });

  test("Prove consumer migration with independent control and detail perturbations", () => {
    readPart(Gurney.part({ thickness: 0.18 }), (bed) => {
      bed.stands("top", [0, 0.8755, 0], [0, 1, 0]);
      bed.shifts("top", { lift: 0.1 }, [0, 0.1, 0]);
      bed.locks({ brake: 1 }, { brake: 1, caster1Roll: 10 });
    });
    const detail = checkPartDetailCoverage([{
      key: "lost-detail", owner: "AC36", target: "AC36:Box",
      build: () => Part.leaf({
        element: {
          shape: { type: "box", width: 0.1, height: 0.04, depth: 0.2 },
          material: "wood", weight: { type: "measured", kg: 0.4 },
        },
        ports: {},
      }),
    }]);
    assert.equal(detail.differing, 0);
    assert.ok(detail.findings.some((finding) => finding.key === "lost-detail" && finding.kind === "equal-detail"));
  });

  test("keeps the public surface of runners", () => {
    const { inventory } = readArchetypeMigration();
    const routes = subjectRoutes(inventory);
    const runner = routes.filter((row) => row.template === "Runner");
    assert.deepEqual(runner.map((row) => row.id.split("#")[1]).sort(),
      ["AutoMovieArchetypeGurney", "AutoMovieArchetypeRickshaw"]);
    assert.ok(runner.every((row) => row.sizes.length && row.consumers.length && row.calls.includes("part")));
    const subjects = inventory.filter((row) => row.package === "archetypes" &&
      !row.module.startsWith("models/core/"));
    assert.deepEqual(
      routes.flatMap((row) => row.calls.map((method) => row.id + "." + method)).sort(),
      subjects.map((row) => row.module + "#" + row.exportName + "." + row.method).sort(),
    );

    // The tips stand 1.6 m ahead of the axle. Both hands centre 60 mm behind them.
    for (const spacing of [0.5, 0.6]) {
      const part = Rickshaw.part({
        model: "specimen", length: 2.1, width: 1.05, wheelDiameter: 1,
        shaftSpacing: spacing, gripLength: 0.12, gripHeight: 0.83,
        hood: { radius: 0.55, height: 0.25, cover: 110 },
      });
      readPart(part, (cart) => {
        cart.stands("leftGrip", [spacing / 2, 0.83, 1.54]);
        cart.stands("rightGrip", [-spacing / 2, 0.83, 1.54]);
        cart.stands("coupling", [0, 0.83, 1.54]);
        assert.ok(Math.abs(cart.follows("hoodFold", "hood", 60) - 30) <= 1e-9);
        cart.refuses({ hood: -1 });
      });
    }
    readPart(Gurney.part(), (bed) => {
      const raised = { lift: 0.1, caster1Roll: 90 };
      bed.shifts("caster1RollMark", raised, [0, -0.1, -0.1]);
      bed.shifts("top", raised, [0, 0.1, 0]);
      bed.locks({ ...raised, brake: 1 }, { ...raised, brake: 1, caster1Roll: 0 });
    });
  });

  test("keeps every published garment module", () => {
    const { graph } = getPublishedGraph();
    assert.ok(graph.garmentModules.length > 0);
    assert.deepEqual(GARMENT_ROUTES, Object.fromEntries(graph.garmentModules.map((id) => [id, "keep"])));
  });

  test("accounts for 459 baseline create model modules plus 23 supporting and environment entries outside models/garment", (): void => {
    const { graph } = getPublishedGraph();
    const { baseline, inventory, destinations } = readArchetypeMigration();

    assert.equal(baseline.commit, "b889fb0634907c8bdd89702b0487e532a4f14909");

    const modelCreateModules: Set<string> = new Set(
      baseline.calls
        .filter(
          (call): boolean =>
            call.module.startsWith("models/") && call.method === "create",
        )
        .map((call): string => call.module),
    );
    const supportingAndEnvironmentModules: Set<string> = new Set(
      baseline.calls
        .map((call): string => call.module)
        .filter((module: string): boolean => !modelCreateModules.has(module)),
    );

    assert.equal(modelCreateModules.size, 459);
    assert.equal(supportingAndEnvironmentModules.size, 23);
    assert.equal(
      modelCreateModules.size + supportingAndEnvironmentModules.size,
      482,
    );

    // Storage furniture is counted separately from clothing construction.
    assert.ok(
      modelCreateModules.has(
        "models/furniture/AutoMovieArchetypeGarmentStorage.ts",
      ),
    );
    assert.equal(
      baseline.calls.some((call): boolean =>
        call.module.startsWith("models/garment/"),
      ),
      false,
    );
    assert.equal(
      inventory.some((entry): boolean =>
        entry.module.startsWith("models/garment/"),
      ),
      false,
    );
    assert.ok(graph.bridgeModules.length > 0);

    // Newly introduced exports since baseline are captured and reported as added.
    const report: IArchetypeCatalogCoverageReport =
      compareArchetypeCatalogCoverage({
        graph,
        baseline,
        inventory,
        destinations,
        fixtures: archetypeMigrationFixtures,
      });
    assert.deepEqual(report.findings, []);
    assert.ok(
      report.added.includes(
        "models/core/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.leaf",
      ),
    );
    assert.ok(
      report.added.includes(
        "models/core/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.assemble",
      ),
    );
  });

  test("distinguishes WheelHub.create and WheelService.createHub as two public calls sharing one builder", (): void => {
    const { sources, graph } = getPublishedGraph();
    const { baseline, inventory, destinations } = readArchetypeMigration();

    const liveHub: IArchetypePublishedExport | undefined = graph.entries.find(
      (entry: IArchetypePublishedExport): boolean =>
        keyOf(entry) === WHEEL_HUB_KEY,
    );
    const liveServiceHub: IArchetypePublishedExport | undefined =
      graph.entries.find(
        (entry: IArchetypePublishedExport): boolean =>
          keyOf(entry) === WHEEL_SERVICE_HUB_KEY,
      );
    assert.ok(liveHub !== undefined);
    assert.ok(liveServiceHub !== undefined);
    assert.equal(liveHub.sharedBuilder, WHEEL_HUB_BUILDER);
    assert.equal(liveServiceHub.sharedBuilder, WHEEL_HUB_BUILDER);
    assert.deepEqual(liveHub.affordances, [
      "fastenerMount",
      "liftMount",
      "mount",
      "spin",
    ]);
    assert.deepEqual(liveServiceHub.affordances, liveHub.affordances);

    const reach = createArchetypeReach(createSourceLoader(sources));
    const hubReach = reach("src/internal/wheel-service/createWheelServiceHub.ts");
    assert.ok(hubReach.joints.has("spin"));
    assert.ok(hubReach.sites.has("mount"));

    const invHub: IArchetypeMigrationEntry | undefined = inventory.find(
      (entry: IArchetypeMigrationEntry): boolean =>
        keyOf(entry) === WHEEL_HUB_KEY,
    );
    const invServiceHub: IArchetypeMigrationEntry | undefined = inventory.find(
      (entry: IArchetypeMigrationEntry): boolean =>
        keyOf(entry) === WHEEL_SERVICE_HUB_KEY,
    );
    assert.ok(invHub !== undefined);
    assert.ok(invServiceHub !== undefined);
    assert.equal(invHub.classification, "consolidated");
    assert.equal(invServiceHub.classification, "consolidated");
    assert.equal(invHub.target, "AC31:WheelHub");
    assert.equal(invServiceHub.target, "AC31:WheelHub");
    assert.equal(invHub.sharedBuilder, WHEEL_HUB_BUILDER);
    assert.equal(invServiceHub.sharedBuilder, WHEEL_HUB_BUILDER);

    // Clearing sharedBuilder on one sibling must be detected.
    const unsharedInventory: readonly IArchetypeMigrationEntry[] = inventory.map(
      (entry: IArchetypeMigrationEntry): IArchetypeMigrationEntry =>
        keyOf(entry) === WHEEL_SERVICE_HUB_KEY
          ? { ...entry, sharedBuilder: null }
          : entry,
    );
    const report: IArchetypeCatalogCoverageReport =
      compareArchetypeCatalogCoverage({
        graph,
        baseline,
        inventory: unsharedInventory,
        destinations,
        fixtures: archetypeMigrationFixtures,
      });
    assert.deepEqual(report.findings, [
      {
        kind: "unshared-builder",
        subject: WHEEL_SERVICE_HUB_KEY,
        detail: WHEEL_HUB_BUILDER,
      },
    ]);

    // Equivalent shared-builder guard for composable WheelHub.part and WheelService.partHub.
    const livePartHub: IArchetypePublishedExport | undefined = graph.entries.find(
      (entry: IArchetypePublishedExport): boolean =>
        keyOf(entry) === WHEEL_HUB_PART_KEY,
    );
    const liveServicePartHub: IArchetypePublishedExport | undefined =
      graph.entries.find(
        (entry: IArchetypePublishedExport): boolean =>
          keyOf(entry) === WHEEL_SERVICE_PART_HUB_KEY,
      );
    assert.ok(livePartHub !== undefined);
    assert.ok(liveServicePartHub !== undefined);
    assert.equal(livePartHub.sharedBuilder, WHEEL_HUB_PART_BUILDER);
    assert.equal(liveServicePartHub.sharedBuilder, WHEEL_HUB_PART_BUILDER);

    const unsharedPartInventory: readonly IArchetypeMigrationEntry[] =
      inventory.map(
        (entry: IArchetypeMigrationEntry): IArchetypeMigrationEntry =>
          keyOf(entry) === WHEEL_SERVICE_PART_HUB_KEY
            ? { ...entry, sharedBuilder: null }
            : entry,
      );
    const partReport: IArchetypeCatalogCoverageReport =
      compareArchetypeCatalogCoverage({
        graph,
        baseline,
        inventory: unsharedPartInventory,
        destinations,
        fixtures: archetypeMigrationFixtures,
      });
    assert.deepEqual(partReport.findings, [
      {
        kind: "unshared-builder",
        subject: WHEEL_SERVICE_PART_HUB_KEY,
        detail: WHEEL_HUB_PART_BUILDER,
      },
    ]);
  });

  test("keeps the inventory valid after removing registry discovery and retired baseline sources", (): void => {
    const { graph } = getPublishedGraph();
    const { baseline, inventory, destinations } = readArchetypeMigration();

    const registryKey: string =
      "models/AutoMovieArchetypeFamilies.ts#AutoMovieArchetypeFamilies";
    const retiredGraph: Pick<IArchetypePublishedGraph, "entries"> = {
      entries: graph.entries.filter(
        (entry: IArchetypePublishedExport): boolean =>
          keyOf(entry) !== registryKey && keyOf(entry) !== WHEEL_HUB_KEY,
      ),
    };

    const report: IArchetypeCatalogCoverageReport =
      compareArchetypeCatalogCoverage({
        graph: retiredGraph,
        baseline,
        inventory,
        destinations,
        fixtures: archetypeMigrationFixtures,
      });
    assert.deepEqual(report.findings, []);
    assert.deepEqual(report.removed, [
      registryKey,
      WHEEL_HUB_KEY,
      ...baseline.calls.filter((call) => call.module.startsWith("environments/")).map(keyOf),
    ].sort(order));
    for (const method of ["create", "part"])
      assert.ok(report.added.includes(
        `models/vehicles/land/AutoMovieArchetypeCoasterCar.ts#AutoMovieArchetypeCoasterCar.${method}`,
      ));
  });

  test("removes a call only after its destination carries every name and variant", (): void => {
    const module: string = "models/weapons/AutoMovieArchetypeHandgun.ts";
    const exportName: string = "AutoMovieArchetypeHandgun";
    const target: string = "AC38:Handgun";
    const facts = {
      module,
      exportName,
      parameters: [],
      units: [],
      seedLaw: null,
      detailBehavior: "none",
      internalCallPaths: [],
      uses: {},
      sharedBuilder: null,
      expectedBehavior: "",
    } as const;
    const variants: readonly string[] = ["frame=flintlock", "frame=revolver"];
    const created: IArchetypeMigrationEntry = {
      ...facts,
      method: "create",
      variants,
      contactNames: ["chamber1", "grip"],
      controlNames: ["gate"],
      specialMotion: [],
      package: "archetypes",
      owner: "AC38",
      classification: "consolidated",
      target,
      reason: "",
    };
    const published = (
      method: string,
      offered: readonly string[],
      affordances: readonly string[],
    ): IArchetypePublishedExport => ({
      ...facts,
      method,
      variants: offered,
      affordances,
      exportKind: "namespace",
      subpaths: ["."],
      bridges: [],
      aliases: [],
    });
    const create: IArchetypePublishedExport = published("create", variants, [
      "chamber1",
      "gate",
      "grip",
    ]);
    type Fixture = Parameters<
      typeof compareArchetypeCatalogCoverage
    >[0]["fixtures"][number];
    const fixture = (
      method: string,
      expectedContacts: readonly string[],
      expectedControls: readonly string[],
    ): Fixture => ({
      module, exportName, method, target,
      expectedAffordances: [...expectedContacts, ...expectedControls],
      expectedContacts,
      expectedControls,
    });
    const compare = (
      entries: readonly IArchetypePublishedExport[],
      fixtures: readonly Fixture[],
    ): IArchetypeCatalogCoverageReport["findings"] =>
      compareArchetypeCatalogCoverage({
        graph: { entries },
        baseline: {
          commit: "",
          calls: [{ module, exportName, method: "create", variants }],
        },
        inventory: [
          created,
          { ...created, method: "part", contactNames: [], controlNames: [] },
        ],
        destinations: [{ target, owner: "AC38", variants, uses: [] }],
        fixtures,
      }).findings;

    // The old call still serves every name, whatever its replacement lacks.
    assert.deepEqual(
      compare([create, published("part", ["frame=revolver"], [])], []),
      [],
    );

    // One preset shows two of three names, and its type takes one of two frames.
    assert.deepEqual(
      compare(
        [published("part", ["frame=revolver"], [])],
        [fixture("part", ["base", "grip"], []), fixture("part", [], ["gate"])],
      ),
      [
        { kind: "lost-affordance", subject: target, detail: "chamber1" },
        { kind: "lost-variant", subject: target, detail: "frame=flintlock" },
      ],
    );

    // A fixture of the removed call itself proves nothing.
    assert.deepEqual(
      compare(
        [published("part", variants, [])],
        [fixture("create", ["chamber1", "grip"], ["gate"])],
      ).map(({ kind, detail }) => [kind, detail]),
      [
        ["lost-affordance", "chamber1"],
        ["lost-affordance", "gate"],
        ["lost-affordance", "grip"],
      ],
    );

    assert.deepEqual(
      compare(
        [published("part", variants, [])],
        [fixture("part", ["chamber1", "grip"], ["gate"])],
      ),
      [],
    );
  });

  test("still counts an export as published once it gains its first call", (): void => {
    const module: string = "models/animals/domestic/AutoMovieArchetypeQuadrupedEars.ts";
    const exportName: string = "AutoMovieArchetypeQuadrupedEars";
    const { graph } = getPublishedGraph();
    const calls = [{ module, exportName, method: null, variants: ["default"] }];
    const removed = (
      entries: readonly IArchetypePublishedExport[],
    ): readonly string[] =>
      compareArchetypeCatalogCoverage({
        graph: { entries },
        baseline: { commit: "", calls },
        inventory: [],
        destinations: [],
        fixtures: [],
      }).removed;
    const own: readonly IArchetypePublishedExport[] = graph.entries.filter(
      (entry) => entry.module === module,
    );

    assert.deepEqual(own.map(({ method }) => method), ["part"]);
    assert.deepEqual(removed(own), []);
    assert.deepEqual(removed([]), [`${module}#${exportName}`]);
  });

  test("reports every bidirectional inventory and destination discrepancy", (): void => {
    const { graph } = getPublishedGraph();
    const { baseline, inventory, destinations } = readArchetypeMigration();

    const hubEntry: IArchetypeMigrationEntry = inventory.find(
      (entry: IArchetypeMigrationEntry): boolean =>
        keyOf(entry) === WHEEL_HUB_KEY,
    )!;
    assert.notEqual(hubEntry.classification, "retired");
    const keptHub: IArchetypeMigrationEntry.IKept =
      hubEntry as IArchetypeMigrationEntry.IKept;
    const mutatedInventory: IArchetypeMigrationEntry[] = [
      ...inventory.map(
        (entry: IArchetypeMigrationEntry): IArchetypeMigrationEntry => {
          if (keyOf(entry) === WHEEL_SERVICE_HUB_KEY) {
            return {
              ...entry,
              controlNames: [],
            };
          }
          if (entry.module === "models/props/equipment/AutoMovieArchetypeWalker.ts") {
            return {
              ...entry,
              variants: entry.variants.filter(
                (variant: string): boolean => variant !== "variant=rollator",
              ),
            };
          }
          return entry;
        },
      ),
      keptHub,
      {
        ...keptHub,
        module: "models/garment/AutoMovieArchetypeShirt.ts",
        exportName: "AutoMovieArchetypeShirt",
        target: "AC31:WheelHub",
      },
      {
        ...keptHub,
        module: "models/unknown/AutoMovieArchetypeGhost.ts",
        exportName: "AutoMovieArchetypeGhost",
        target: "AC31:MissingDestination",
      },
    ];

    const mutatedDestinations: IArchetypeMigrationDestination[] = [
      ...destinations.map(
        (
          destination: IArchetypeMigrationDestination,
        ): IArchetypeMigrationDestination => {
          if (destination.target === "AC34:Dog") {
            return {
              ...destination,
              uses: destination.uses.filter(
                (use: string): boolean => use !== "motions",
              ),
            };
          }
          if (destination.target === "AC31:WheelHub") {
            return {
              ...destination,
              variants: [...destination.variants, "staleVariant=extra"],
              uses: [...destination.uses, "staleUse"],
            };
          }
          return destination;
        },
      ),
      destinations[0]!,
      {
        target: "AC31:UnclaimedDestination",
        owner: "AC31",
        variants: ["default"],
        uses: [],
      },
    ];

    const report: IArchetypeCatalogCoverageReport =
      compareArchetypeCatalogCoverage({
        graph,
        baseline,
        inventory: mutatedInventory,
        destinations: mutatedDestinations,
        fixtures: archetypeMigrationFixtures,
      });

    const kinds: Set<string> = new Set(
      report.findings.map((finding): string => finding.kind),
    );
    assert.ok(kinds.has("duplicate-entry"));
    assert.ok(kinds.has("excluded-entry"));
    assert.ok(kinds.has("unknown-entry"));
    assert.ok(kinds.has("omitted-variant"));
    assert.ok(kinds.has("omitted-affordance"));
    assert.ok(kinds.has("duplicate-destination"));
    assert.ok(kinds.has("missing-destination"));
    assert.ok(kinds.has("unclaimed-destination"));
    assert.ok(kinds.has("unclaimed-variant"));
    assert.ok(kinds.has("missing-use"));
    assert.ok(kinds.has("unclaimed-use"));
  });

  test("executes independent migration fixtures without loading registry discovery", (): void => {
    const { inventory } = readArchetypeMigration();
    const byKey: Map<string, IArchetypeMigrationEntry> = new Map(
      inventory.map(
        (
          entry: IArchetypeMigrationEntry,
        ): [string, IArchetypeMigrationEntry] => [keyOf(entry), entry],
      ),
    );

    assert.ok(archetypeMigrationFixtures.length >= 6);
    const compiler: AutoMovieCompiler = new AutoMovieCompiler();
    try {
      for (const fixture of archetypeMigrationFixtures) {
        const entry: IArchetypeMigrationEntry | undefined = byKey.get(
          keyOf(fixture),
        );
        assert.ok(entry !== undefined, `Missing inventory entry for ${fixture.id}`);
        assert.equal(entry.owner, fixture.owner);
        assert.equal(entry.target, fixture.target);
        assert.ok(entry.variants.includes(fixture.variant));

        const produced: unknown = fixture.create();
        assert.equal(typeof produced, "object");
        assert.ok(produced !== null);
        const record = produced as {
          readonly type?: string;
          readonly sites?:
            | readonly { readonly id: string }[]
            | Readonly<Record<string, unknown>>;
          readonly joints?: readonly { readonly id: string }[];
          readonly ports?: Readonly<Record<string, unknown>>;
          readonly controls?: Readonly<Record<string, unknown>>;
          readonly bands?: Readonly<Record<string, unknown>>;
          readonly places?: readonly { readonly name: string }[];
          readonly children?: readonly { readonly name: string }[];
        };

        let actualContacts: string[];
        let actualControls: string[];
        let actualIds: string[];

        if (record.type === "leaf" || record.type === "assembly") {
          const partModel = Part.model(
            `fixture-${fixture.id}`,
            Part.use(produced as IAutoMoviePart),
          );
          const compiledAffordances = compiler.model.product(partModel, {
            type: "affordances",
          });
          const compiledJoints = compiler.model.product(partModel, {
            type: "joints",
          });
          assert.equal(
            compiledAffordances.success,
            true,
            `Failed compiling affordances for ${fixture.id}`,
          );
          assert.equal(
            compiledJoints.success,
            true,
            `Failed compiling joints for ${fixture.id}`,
          );
          const compiledSites: string[] = (
            compiledAffordances.success ? compiledAffordances.value : []
          )
            .filter((place): boolean => !("kind" in place))
            .map((place): string => place.id);
          const compiledJointIds: string[] = (
            compiledJoints.success ? compiledJoints.value : []
          ).map((joint): string => joint.id);

          actualContacts = [
            ...Object.keys(record.ports ?? {}),
            ...(Array.isArray(record.sites)
              ? []
              : Object.keys(record.sites ?? {})),
            ...compiledSites,
            ...Object.keys(record.bands ?? {}),
          ]
            .filter((id, index, all) => all.indexOf(id) === index)
            .sort(order);
          actualControls = Object.keys(record.controls ?? {}).sort(order);
          if (record.type === "assembly")
            assertFixtureBindings(fixture, produced as IAutoMoviePartAssembly, compiledJointIds);
          else assert.deepEqual(compiledJointIds, []);
          requireArchetypeFixture(compiler.parts.replace([partModel]));
          const reader = requireArchetypeFixture(
            compiler.parts.prepare(partModel.id, {
              ports: Object.keys(record.ports ?? {}),
              controls: actualControls,
            }),
          );
          try {
            const rest = requireArchetypeFixture(reader.pose({}));
            assert.deepEqual(Object.keys(rest.values).sort(order), actualControls, fixture.id);
            if (fixture.id === "wheel-module-composed") {
              assertTriple(rest.ports["mark"]!.xyz, [0.3, 0.13, 0], "wheel at rest");
              for (const spin of [90, 450]) {
                const moved = requireArchetypeFixture(reader.pose({ spin }));
                assertTriple(moved.ports["mark"]!.xyz, [0, 0.13, -0.3], `spin ${spin}`);
              }
            }
          } finally {
            reader.close();
          }
          actualIds = [...actualContacts, ...actualControls]
            .filter((id, index, all) => all.indexOf(id) === index)
            .sort(order);
        } else if (record.type === "space") {
          const space: IAutoMoviePartSpace = produced as IAutoMoviePartSpace;
          if (space.layout !== undefined) {
            // The space binds the named sizes of its layout.
            const compiledLayout = compiler.environment.compile({
              type: "environment",
              id: space.id,
              entries: [],
              space: { type: "space", id: space.id, layout: space.layout, places: [] },
            });
            assert.equal(
              compiledLayout.success,
              true,
              `Failed compiling space layout for ${fixture.id}`,
            );
          }
          for (const place of space.places) {
            if (
              place.use.part.type !== "leaf" &&
              place.use.part.type !== "assembly"
            )
              continue;
            const placedPart = compiler.model.product(
              Part.model(`fixture-${fixture.id}-${place.name}`, place.use),
              { type: "affordances" },
            );
            assert.equal(
              placedPart.success,
              true,
              `Failed compiling placed part ${place.name} for ${fixture.id}`,
            );
          }
          actualContacts = [
            ...space.places.map((place): string => place.name),
            ...(space.children ?? []).map((child): string => child.name),
          ].sort(order);
          actualControls = [];
          actualIds = actualContacts;
        } else {
          const decl = produced as IAutoMovieModelDeclaration;
          const compiledAffordances = compiler.model.product(decl, {
            type: "affordances",
          });
          const compiledJoints = compiler.model.product(decl, {
            type: "joints",
          });
          assert.equal(
            compiledAffordances.success,
            true,
            `Failed compiling legacy affordances for ${fixture.id}`,
          );
          assert.equal(
            compiledJoints.success,
            true,
            `Failed compiling legacy joints for ${fixture.id}`,
          );
          actualContacts = (
            compiledAffordances.success ? compiledAffordances.value : []
          )
            .filter((place): boolean => !("kind" in place))
            .map((place): string => place.id)
            .sort(order);
          actualControls = (
            compiledJoints.success ? compiledJoints.value : []
          )
            .map((joint): string => joint.id)
            .sort(order);
          actualIds = [...actualContacts, ...actualControls]
            .filter((id, index, all) => all.indexOf(id) === index)
            .sort(order);
        }

        assert.deepEqual(
          actualIds,
          [...fixture.expectedAffordances].sort(order),
          `Unexpected affordances for fixture ${fixture.id}`,
        );
        if (fixture.expectedContacts !== undefined) {
          assert.deepEqual(
            actualContacts,
            [...fixture.expectedContacts].sort(order),
            `Unexpected contacts for fixture ${fixture.id}`,
          );
        }
        if (fixture.expectedControls !== undefined) {
          assert.deepEqual(
            actualControls,
            [...fixture.expectedControls].sort(order),
            `Unexpected controls for fixture ${fixture.id}`,
          );
        }
      }
    } finally {
      compiler.close();
    }
  });
});
