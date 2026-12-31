import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryModel } from "@automovie/geometry";
import type {
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeTube,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
  IAutoMoviePartSpace,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { comparePartProducts } from "../../../internal/test/part-changes/comparePartProducts";
import { readPartProducts } from "../../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeBicycle } from "../../../templates/vehicles/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCello } from "../../../templates/music/AutoMovieArchetypeCello";
import { AutoMovieArchetypeDoor } from "../../../templates/architecture/AutoMovieArchetypeDoor";
import { AutoMovieArchetypeFish } from "../../../templates/animals/AutoMovieArchetypeFish";
import { AutoMovieArchetypeFlower } from "../../../templates/nature/AutoMovieArchetypeFlower";
import { AutoMovieArchetypeJellyfish } from "../../../templates/animals/AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypePanel } from "../../../templates/architecture/AutoMovieArchetypePanel";
import { AutoMovieArchetypeRowingMachine } from "../../../templates/gym/AutoMovieArchetypeRowingMachine";
import { AutoMovieArchetypeShrub } from "../../../templates/nature/AutoMovieArchetypeShrub";
import { AutoMovieArchetypeSquid } from "../../../templates/animals/AutoMovieArchetypeSquid";
import { AutoMovieArchetypeTent } from "../../../templates/nature/AutoMovieArchetypeTent";
import { AutoMovieArchetypeTree } from "../../../templates/nature/AutoMovieArchetypeTree";
import { AutoMovieArchetypeUmbrella } from "../../../templates/props/household/AutoMovieArchetypeUmbrella";
import { AutoMovieArchetypeViolin } from "../../../templates/music/AutoMovieArchetypeViolin";
import { AutoMovieArchetypeWheelModule } from "../../../templates/vehicles/AutoMovieArchetypeWheelModule";
import { AutoMovieArchetypeWindow } from "../../../templates/architecture/AutoMovieArchetypeWindow";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeGurney } from "../../../templates/furniture/AutoMovieArchetypeGurney";
import * as OriginalPiano from "../../../internal/models/music/AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeUprightPiano } from "../../../templates/music/AutoMovieArchetypeUprightPiano";
import { AutoMovieArchetypeRickshaw } from "../../../templates/vehicles/AutoMovieArchetypeRickshaw";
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
  "templates/vehicles/AutoMovieArchetypeWheelHub.ts#AutoMovieArchetypeWheelHub.part";
const WHEEL_SERVICE_HUB_KEY: string =
  "templates/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partHub";
const WHEEL_HUB_BUILDER: string =
  "internal/part-templates/wheel-service/declareServiceHubPart.ts#declareServiceHubPart";
const WHEEL_HUB_PART_KEY: string =
  "templates/vehicles/AutoMovieArchetypeWheelHub.ts#AutoMovieArchetypeWheelHub.part";
const WHEEL_SERVICE_PART_HUB_KEY: string =
  "templates/vehicles/AutoMovieArchetypeWheelService.ts#AutoMovieArchetypeWheelService.partHub";
const WHEEL_HUB_PART_BUILDER: string =
  "internal/part-templates/wheel-service/declareServiceHubPart.ts#declareServiceHubPart";

let cachedSources: IArchetypeSources | undefined;
let cachedGraph: ReturnType<typeof discoverPublishedArchetypes> | undefined;

function getPublishedGraph(): {
  readonly sources: IArchetypeSources;
  readonly graph: ReturnType<typeof discoverPublishedArchetypes>;
} {
  if (cachedSources === undefined || cachedGraph === undefined) {
    cachedSources = readArchetypeSources(READERS);
    const { inventory } = readArchetypeMigration();
    cachedGraph = discoverPublishedArchetypes(cachedSources, inventory.map((row) => row.exportName));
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
  const source = owner === undefined ? part : part.uses[owner]?.part;
  assert.ok(source?.type === "assembly", fixture.id);
  const target = AutoMovieGeometryModel.expandPartGroups(source, (e) => assert.fail(e.reason));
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
  return AutoMovieArchetypePart.leaf({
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
          compiler.parts.replace([AutoMovieArchetypePart.model("box", AutoMovieArchetypePart.use(turnedBox(), { detail }))]),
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
      [9021, "KeyField", ["UprightPiano"]],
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
      controls: { spin: AutoMovieArchetypePart.ref("wheel", "spin") },
    }, joints), /wheel-module-composed.spin/);
    assert.throws(() => assertFixtureBindings(wheel, part, [...joints, "wheel:spin"]), /Physical joints/);
  });

  test.each(READERS.filter((folder) => !folder.startsWith("packages/archetypes/")))(
    "records each reader in %s on the exact method including grouped exports",
    (folder) => {
      const { inventory } = readArchetypeMigration();
      const { readersOf } = getPublishedGraph().graph;
      const owner = folder.startsWith("packages/") ? folder.split("/")[1]! : folder.split("/")[0]!;
      const missing: string[] = [];
      for (const { exportName, method, uses } of inventory) {
        if (method === null) continue;
        for (const path of readersOf(exportName, method))
          if (path.startsWith(folder + "/") && !uses[owner]?.includes(path))
            missing.push(`${exportName}.${method} ${path}`);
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
    readPart(AutoMovieArchetypeGurney.part({ thickness: 0.18 }), (bed) => {
      bed.stands("top", [0, 0.8755, 0], [0, 1, 0]);
      bed.shifts("top", { lift: 0.1 }, [0, 0.1, 0]);
      bed.locks({ brake: 1 }, { brake: 1, caster1Roll: 10 });
    });
    const detail = checkPartDetailCoverage([{
      key: "lost-detail", owner: "AC36", target: "AC36:Box",
      build: () => AutoMovieArchetypePart.leaf({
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

  test("keeps the public surface of KeyField presets", () => {
    const routes = subjectRoutes(readArchetypeMigration().inventory).filter((row) => row.template === "KeyField");
    assert.deepEqual(routes.map(({ calls }) => [...calls].sort()), [["create", "part"]]);
    const compiler = new AutoMovieCompiler();
    // Independent structural reference: one fixed connection per copy, with no parent axis.
    const fixedBank = (bank: IAutoMoviePartAssembly) => {
      const { copies, part } = bank.uses.keys!;
      assert.ok(copies);
      const names = (role: string) => Object.fromEntries(
        copies.map(({ key }) => [key, AutoMovieArchetypePart.ref("keys", role, key)]),
      );
      return AutoMovieArchetypePart.assemble({
        base: "bed", uses: { bed: bank.uses.bed!, keys: AutoMovieArchetypePart.repeat(AutoMovieArchetypePart.use(part), copies) },
        joins: Object.fromEntries(copies.map(({ key }) => [
          "key:" + key, AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("bed", "slot:" + key), AutoMovieArchetypePart.ref("keys", "base", key)),
        ])),
        ports: { base: AutoMovieArchetypePart.ref("bed", "base") },
        sites: { ...names("face"), keybed: AutoMovieArchetypePart.ref("bed", "keybed") },
        controls: names("press"),
      });
    };
    const compare = (preset: IAutoMoviePartAssembly, replacement: IAutoMoviePartAssembly, name: string) => {
      for (const stroke of [0.01, 0.011]) {
        const state = { [name]: stroke };
        const original = readPartProducts(compiler, preset, state);
        const next = readPartProducts(compiler, replacement, state);
        for (const [product, changes] of Object.entries(comparePartProducts(original, next)))
          assert.deepEqual(changes, [], product);
        if (stroke === 0.01) assert.deepEqual(next.errors, []);
        else {
          assert.equal(next.errors.length, 1);
          const [finding] = next.errors;
          assert.equal(finding!.kind, "range");
          assert.equal(finding!.value, stroke);
          // The reader locates a rejected pose in values/<control>, independently of the source file.
          readPart(replacement, (part) => part.refuses(state));
        }
      }
    };
    try {
      const build = { keys: 3, pedals: 1 } as const;
      const piano = AutoMovieArchetypeUprightPiano.part({ build, kg: 228 });
      const uses = { ...piano.uses };
      for (const name of ["whiteKeyRight", "blackKey", "whiteKeyLeft"]) {
        const row = uses[name]!;
        assert.ok(row.part.type === "assembly");
        uses[name] = { ...row, part: fixedBank(row.part) };
      }
      compare({ ...piano, uses }, piano, "key1");

      // The drawn piano publishes its sliders as joints. The part forwards the child controls.
      const { mass, ...sizes } = AutoMovieArchetypeUprightPiano.REFERENCE;
      for (const [keys, lowest, pedals] of [[61, 36, 1], [88, 21, 3]] as const) {
        const setup = { ...sizes, build: { keys, lowest, pedals } };
        const drawn = readPartProducts(compiler, OriginalPiano.AutoMovieArchetypeUprightPiano.create({ ...setup, mass }, 23));
        const assembled = readPartProducts(compiler, AutoMovieArchetypeUprightPiano.part({ ...setup, kg: mass }));
        const names = [
          ...Array.from({ length: keys }, (_, i) => "key" + (i + 1)),
          "lid", "topLid", "damperPedalHinge",
          ...(pedals === 3 ? ["middlePedalHinge", "softPedalHinge"] : []),
        ].sort();
        for (const product of [drawn, assembled]) {
          assert.deepEqual(product.errors, []);
          assert.ok(Math.abs(product.weight!.mass - 228) < 1e-8);
          assert.deepEqual(Object.keys(product.controls!).sort(), names);
          const axes = product.joints!.flatMap((joint) => joint.axes);
          assert.equal(axes.length, names.length);
          const slides = axes.filter(({ unit }) => unit === "m");
          assert.equal(slides.length, keys);
          for (const axis of slides) assert.deepEqual(axis.range, [0, 0.01]);
        }
      }
    } finally {
      compiler.close();
    }
  });

  test("keeps the public surface of runners", () => {
    const { inventory } = readArchetypeMigration();
    const routes = subjectRoutes(inventory);
    const runner = routes.filter((row) => row.template === "Runner");
    assert.deepEqual(runner.map((row) => row.id.split("#")[1]).sort(),
      ["AutoMovieArchetypeGurney", "AutoMovieArchetypeRickshaw"]);
    assert.ok(runner.every((row) => row.sizes.length && row.consumers.length && row.calls.includes("part")));
    const subjects = inventory.filter((row) => row.package === "archetypes" &&
      !row.module.startsWith("primitives/"));
    assert.deepEqual(
      routes.flatMap((row) => row.calls.map((method) => row.id + "." + method)).sort(),
      subjects.map((row) => row.module + "#" + row.exportName + "." + row.method).sort(),
    );

    // The tips stand 1.6 m ahead of the axle. Both hands centre 60 mm behind them.
    for (const spacing of [0.5, 0.6]) {
      const part = AutoMovieArchetypeRickshaw.part({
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
    readPart(AutoMovieArchetypeGurney.part(), (bed) => {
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
        entry.module.startsWith("models/garment/") ||
        entry.module.startsWith("primitives/garment/") ||
        entry.module.startsWith("templates/garments/"),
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
        "primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.leaf",
      ),
    );
    assert.ok(
      report.added.includes(
        "primitives/assembly/AutoMovieArchetypePart.ts#AutoMovieArchetypePart.assemble",
      ),
    );
  });

  test("distinguishes WheelHub.part and WheelService.partHub as two public calls sharing one builder", (): void => {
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
    const hubReach = reach("src/internal/part-templates/wheel-service/declareServiceHubPart.ts");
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
      ...baseline.calls
        .filter((call) => call.module.startsWith("models/") && call.method === "create")
        .map(keyOf),
      ...baseline.calls.filter((call) => call.module.startsWith("environments/")).map(keyOf),
    ].sort(order));
    assert.ok(report.added.includes(
      "templates/vehicles/AutoMovieArchetypeCoasterCar.ts#AutoMovieArchetypeCoasterCar.part",
    ));
  });

  test("removes a call only after its destination carries every name and variant", (): void => {
    const module: string = "templates/weapons/AutoMovieArchetypeHandgun.ts";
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
    const module: string = "templates/animals/AutoMovieArchetypeQuadrupedEars.ts";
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
          if (entry.module === "templates/props/AutoMovieArchetypeWalker.ts") {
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
        module: "templates/garments/AutoMovieArchetypeShirt.ts",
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

  describe("executes independent migration fixtures without loading registry discovery", (): void => {
    const { inventory } = readArchetypeMigration();
    const byKey: Map<string, IArchetypeMigrationEntry> = new Map(
      inventory.map(
        (
          entry: IArchetypeMigrationEntry,
        ): [string, IArchetypeMigrationEntry] => [keyOf(entry), entry],
      ),
    );

    test("retains the independent fixtures", () => {
      assert.ok(archetypeMigrationFixtures.length >= 6);
    });
    test.each(archetypeMigrationFixtures)("$id", (fixture) => {
      const compiler: AutoMovieCompiler = new AutoMovieCompiler();
      try {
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
          const partModel = AutoMovieArchetypePart.model(
            `fixture-${fixture.id}`,
            AutoMovieArchetypePart.use(produced as IAutoMoviePart),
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

          // Compile the authored declaration, then compare its published names with the fixture.
          const assembly = record.type === "assembly"
            ? AutoMovieGeometryModel.expandPartGroups(produced as IAutoMoviePartAssembly, (e) => assert.fail(e.reason))
            : undefined;
          const surface = assembly ?? record;
          actualContacts = [
            ...Object.keys(surface.ports ?? {}),
            ...(Array.isArray(surface.sites)
              ? []
              : Object.keys(surface.sites ?? {})),
            ...compiledSites,
            ...Object.keys(surface.bands ?? {}),
          ]
            .filter((id, index, all) => all.indexOf(id) === index)
            .sort(order);
          actualControls = Object.keys(surface.controls ?? {}).sort(order);
          if (assembly)
            assertFixtureBindings(fixture, assembly, compiledJointIds);
          else assert.deepEqual(compiledJointIds, []);
          requireArchetypeFixture(compiler.parts.replace([partModel]));
          const reader = requireArchetypeFixture(
            compiler.parts.prepare(partModel.id, {
              ports: Object.keys(surface.ports ?? {}),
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
              AutoMovieArchetypePart.model(`fixture-${fixture.id}-${place.name}`, place.use),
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
      } finally {
        compiler.close();
      }
    });
  });
});

// Rebuild the direct joins from the stock mounting addresses. Leave the original
// pieces, their drawings and all unrelated mechanisms in both compilations.
function directMounts(
  preset: IAutoMoviePartAssembly,
  edges: readonly (readonly [joint: string, parent: string, socket: string, child: string, mount: string])[],
): IAutoMoviePartAssembly {
  const uses = { ...preset.uses };
  const joins = { ...preset.joins };
  for (const [id, parent, socket, child, mount] of edges) {
    const { slot, ...use } = uses[child]!;
    assert.deepEqual(slot?.demand, { mount }, id);
    uses[child] = use;
    const from = AutoMovieArchetypePart.ref(parent, socket);
    const to = AutoMovieArchetypePart.ref(child, mount);
    const axis = joins[id]!;
    assert.ok(axis.type === "fixed" || axis.type === "hinge", id);
    joins[id] = axis.type === "fixed" ? AutoMovieArchetypePart.fixed(from, to)
      : AutoMovieArchetypePart.hinge(from, to, axis.range, { drive: axis.drive, home: axis.home });
  }
  return { ...preset, uses, joins };
}

function directChild(
  part: IAutoMoviePartAssembly,
  name: string,
  edges: Parameters<typeof directMounts>[1],
): IAutoMoviePartAssembly {
  const use = part.uses[name]!;
  assert.ok(use.part.type === "assembly");
  return { ...part, uses: { ...part.uses, [name]: { ...use, part: directMounts(use.part, edges) } } };
}

function compareAt(
  compiler: AutoMovieCompiler,
  preset: IAutoMoviePartAssembly,
  before: IAutoMoviePartAssembly,
  state: Readonly<Record<string, number>> = {},
) {
  const original = readPartProducts(compiler, AutoMovieArchetypePart.use(before, { seed: 23 }), state);
  const next = readPartProducts(compiler, AutoMovieArchetypePart.use(preset, { seed: 23 }), state);
  for (const [product, changes] of Object.entries(comparePartProducts(original, next)))
    assert.deepEqual(changes, [], product);
  return next;
}

function comparePreset(
  preset: IAutoMoviePartAssembly,
  before: IAutoMoviePartAssembly,
  state: Readonly<Record<string, number>>,
  refused?: Readonly<Record<string, number>>,
) {
  const compiler = new AutoMovieCompiler();
  try {
    const valid = compareAt(compiler, preset, before, state);
    assert.deepEqual(valid.errors, []);
    assert.ok(valid.weight && valid.weight.mass > 0 && valid.solids && valid.ports);
    for (const [id, value] of Object.entries(state)) assert.equal(valid.controls?.[id], value, id);
    if (refused) {
      const bad = compareAt(compiler, preset, before, refused);
      assert.ok(bad.errors.some((error) => error.kind === "range" &&
        Object.values(refused).some((value) => value === error.value)), JSON.stringify(bad.errors));
      assert.deepEqual(bad.solids, valid.solids);
      readPart(AutoMovieArchetypePart.use(preset, { seed: 23 }), (thing) => thing.refuses(refused));
    }
    return valid;
  } finally {
    compiler.close();
  }
}

function stockGroup(group: string, subjects: readonly string[], issue: number): void {
  const { inventory } = readArchetypeMigration();
  const rows = subjectRoutes(inventory).filter((row) => row.template === group);
  assert.deepEqual(rows.map((row) => row.id.split("#")[1]).sort(),
    subjects.map((name) => "AutoMovieArchetype" + name).sort());
  for (const row of rows) {
    assert.ok(row.sizes.length && row.consumers.length && row.findings.includes(issue), row.id);
    const calls = row.id.endsWith("#AutoMovieArchetypePanel")
      ? ["cutProfile", "doubleSwing", "leaf", "pivot", "slide"]
      : row.id.endsWith("#AutoMovieArchetypeWheelModule")
        ? ["caster", "compose", "helm", "hub", "pairedAxle", "spokedRing", "tyre"]
        : ["create", "part"];
    assert.deepEqual([...row.calls].sort(), calls, row.id);
  }
}

describe("keeps the public surface of Drive presets", () => {
  test("Umbrella moves each pair through the same arc", () => {
    stockGroup("Drive", ["Umbrella", "Bicycle", "RowingMachine"], 9015);
    for (const open of [false, true]) {
      const part = AutoMovieArchetypeUmbrella.part({ open, build: { ribs: 6 }, kg: 0.66 });
      const product = comparePreset(part, directFollowers(part), { runner: 0.05 }, { runner: -0.01 });
      assert.ok(Math.abs(product.weight!.mass - 0.66) < 1e-8);
      for (const row of ["rib", "stretcher"])
        for (let i = 1; i < 6; ++i)
          assert.equal(product.controls?.[row + i], product.controls?.[row + "0"]);
      assert.ok(open ? product.controls!.rib0! < 0 : product.controls!.rib0! > 0);
      // The classic rib reaches 0.588 m from its hinge when open.
      const opening = 75 * Math.PI / 180;
      const length = 0.588 / Math.sin(opening);
      const crank = 0.3 * length;
      const rod = 0.35 * length;
      const closed = crank + rod;
      const opened = crank * Math.cos(opening) + Math.sqrt(rod ** 2 - (crank * Math.sin(opening)) ** 2);
      const stroke = closed - opened;
      const lift = product.couplings?.find(({ id }) => id.endsWith("ribLift"));
      assert.ok(lift?.type === "table");
      const middle = lift.rows.reduce((best, row) =>
        Math.abs(row.leader - stroke / 2) < Math.abs(best.leader - stroke / 2) ? row : best);
      readPart(part, (frame) => {
        assert.equal(frame.sites().includes("canopy"), open);
        for (const travel of [0, stroke / 2, stroke - 0.00001, middle.leader, stroke / 2]) {
          const rib = frame.follows("rib0", "runner", travel);
          assert.ok(Math.abs(frame.follows("rib5", "runner", travel) - rib) < 1e-8);
          const drop = open ? opened + travel : closed - travel;
          const angle = (open ? 75 : 0) + rib;
          const radians = angle * Math.PI / 180;
          // The linkage preserves the rod to 10 micrometres between exact rows.
          const span = Math.hypot(crank * Math.sin(radians), drop - crank * Math.cos(radians));
          assert.ok(Math.abs(span - rod) <= 1e-5, `stretcher at ${travel} m spans ${span} m`);
          if (travel === middle.leader) {
            const cosine = (drop ** 2 + crank ** 2 - rod ** 2) / (2 * drop * crank);
            assert.ok(Math.abs(angle - Math.acos(cosine) * 180 / Math.PI) < 1e-6);
          }
        }
        frame.refuses({ runner: stroke + 0.001 });
      });
    }
  });

  test("Bicycle pedals counter the crank in either direction", () => {
    const part = AutoMovieArchetypeBicycle.part({ steeringLock: 25, spokes: 8, gears: [{ chainring: 40, sprocket: 20 }] });
    const product = comparePreset(part, directFollowers(part), { crank: 90, steering: 25 }, { steering: 26 });
    assert.equal(product.controls?.leftSpindle, -90);
    readPart(part, (ride) => {
      for (const [angle, rise, run] of [
        [0, 0, 0], [90, -0.1725, 0.1725], [180, -0.345, 0], [-90, -0.1725, -0.1725],
      ] as const) {
        ride.shifts("leftPedal", { crank: angle }, [0, rise, run]);
        ride.shifts("rightPedal", { crank: angle }, [0, -rise, -run]);
        for (const pedal of ["leftPedal", "rightPedal"])
          assertTriple(ride.port(pedal, { crank: angle }).out, [0, 1, 0], pedal);
        assert.equal(ride.follows("leftSpindle", "crank", angle), -angle || 0);
        assert.equal(ride.follows("rightSpindle", "crank", angle), -angle || 0);
      }
    });
  });

  test("RowingMachine leaves the handle, seat and optional fan independent", () => {
    const part = AutoMovieArchetypeRowingMachine.part({
      fan: AutoMovieArchetypeRowingMachine.REFERENCE.fan,
      length: 2.5, seatHeight: 0.5, seatThickness: 0.0625, handleRise: 0.3125,
      handleInset: 0.5625, caseDepth: 0.5,
    });
    assert.deepEqual(part.rig?.couplings ?? [], []);
    const chain = part.lines?.chain;
    assert.ok(chain);
    comparePreset(part, { ...part, lines: { chain: {
      ...chain,
      from: { at: AutoMovieArchetypePart.ref("handle", "line/anchor"), offset: [0, 0.75, 0.6875] },
      to: { at: AutoMovieArchetypePart.ref("frame", "line/anchor"), offset: [0, 0.75, 0.75] },
    } } },
      { handleTravel: 0.55, seatTravel: 0.8, fan: 90 }, { seatTravel: 0.81 });
    readPart(part, (machine) => {
      for (const pull of [0, 0.55, 1.1, 0.55]) {
        machine.shifts("handle", { handleTravel: pull }, [0, 0, -pull]);
        machine.shifts("seat", { handleTravel: pull, fan: 90 }, [0, 0, 0]);
      }
      machine.refuses({ handleTravel: 1.2 });
    });
    readPart(AutoMovieArchetypeRowingMachine.part(), (machine) => machine.omits("fan"));
  });
});

function directFollowers(source: IAutoMoviePartAssembly): IAutoMoviePartAssembly {
  const part = AutoMovieGeometryModel.expandPartGroups(source, (e) => assert.fail(e.reason));
  // Keep the sizing declarations around the mechanism in both compilations.
  const drawn = part.uses.drawn;
  if (drawn !== undefined) {
    assert.ok(drawn.part.type === "assembly");
    return {
      ...part,
      uses: { ...part.uses, drawn: { ...drawn, part: directFollowers(drawn.part) } },
    };
  }
  const laws = part.rig?.couplings;
  assert.ok(laws);
  assert.ok(laws.some((law) => law.type === "sum" && law.id.endsWith("Follows")));
  const couplings = laws.map((law) => {
    if (law.type !== "sum" || !law.id.endsWith("Follows")) return law;
    const follower = law.id.slice(0, -"Follows".length);
    const leader = follower.startsWith("rib") ? "rib0" :
      follower.startsWith("stretcher") ? "stretcher0" : "crank";
    return {
      type: "sum" as const, id: law.id,
      terms: [
        { coordinate: { of: follower }, factor: 1 },
        { coordinate: { of: leader }, factor: follower.endsWith("Spindle") ? 1 : -1 },
      ],
      range: { least: 0, most: 0 },
    };
  });
  return { ...part, rig: { ...part.rig, couplings } };
}

describe("keeps the public surface of Skin presets", () => {
  // An independent web of four meridians on each of four stems, at unit height.
  function shrubWeb(width: number): NonNullable<IAutoMoviePartAssembly["webs"]>[string] {
    return {
      closed: true,
      smooth: true,
      material: "plant",
      color: "#2f5a2a",
      roughness: 0.8,
      lines: Array.from({ length: 16 }, (_, i) => {
        const bearing = (i + 0.5) * Math.PI / 8;
        return Array.from({ length: 7 }, (_, j) => {
          const latitude = (j - 3) * Math.PI / 6;
          const radius = 0.5 * width * Math.cos(latitude);
          return {
            at: AutoMovieArchetypePart.ref("stem" + Math.floor(i / 4) + "/crown", "origin"),
            offset: [radius * Math.sin(bearing), 0.46 * Math.sin(latitude), radius * Math.cos(bearing)] as const,
          };
        });
      }),
    };
  }

  test("Shrub binds four meridians per sector without moving the adjacent stem", () => {
    stockGroup("Skin", ["Shrub", "Tent"], 9016);
    for (const width of [1, 1.4]) {
      const part = AutoMovieArchetypeShrub.part({ width, height: 1, form: { stems: 4 }, massKg: 7 });
      const { covers, ...bare } = AutoMovieGeometryModel.expandPartGroups(part, (e) => assert.fail(e.reason));
      assert.deepEqual(covers!.crown!.parts, ["stem0/crown", "stem1/crown", "stem2/crown", "stem3/crown"]);
      assert.equal(covers!.crown!.meridians, 4);
      assert.ok(covers!.crown!.smooth);
      const next = comparePreset(part, { ...bare, webs: { crown: shrubWeb(width) } },
        { stem0: 45 }, { stem0: 91 });
      assert.ok(Math.abs(next.weight!.mass - 7) < 1e-8);
      const compiler = new AutoMovieCompiler();
      try {
        const rigid = readPartProducts(compiler, bare);
        assert.deepEqual(rigid.solids, next.solids);
        assert.deepEqual(rigid.weight, next.weight);
        requireArchetypeFixture(compiler.parts.replace([AutoMovieArchetypePart.model("shrub", AutoMovieArchetypePart.use(part))]));
        const reader = requireArchetypeFixture(compiler.parts.prepare("shrub", { ports: [], controls: ["stem0"] }));
        try {
          assert.ok(reader.webs);
          for (const stem0 of [0, 90, 0]) {
            const { positions }: { positions: ArrayLike<number> } = requireArchetypeFixture(reader.webs({ stem0 })).crown!;
            const at = (i: number) => [positions[3 * i]!, positions[3 * i + 1]!, positions[3 * i + 2]!] as const;
            // The meridian starts at the lower pole and ends at the upper one.
            // A quarter turn around the foot carries height into +Z.
            const footZ = 0.03 * width * Math.SQRT1_2;
            const strip = 2 * 7 * 2; // Two meridians, front and back.
            assert.equal(positions.length, 16 * strip * 3);
            for (let line = 0; line < 16; ++line)
              for (const [index, height] of [[0, 0.08], [6, 1]] as const)
                assertTriple(at(strip * line + index), stem0 && line < 4
                  ? [0, footZ, footZ + height] : [0, height, 0], "pole");
            const [x, y, z] = at(3);
            assert.ok(Math.abs(Math.hypot(x, stem0 ? footZ - y : z) - width / 2) < 1e-6);
            assert.ok(Math.abs((stem0 ? z - footZ : y) - 0.54) < 1e-6);
          }
        } finally {
          reader.close();
        }
      } finally {
        compiler.close();
      }
      readPart(part, (bush) => {
        bush.shifts("stem1Heart", { stem0: 45 }, [0, 0, 0]);
        assert.notDeepEqual(bush.port("stem0Heart", { stem0: 45 }).at, bush.port("stem0Heart").at);
      });
    }
  });
  test("Shrub reports the incompatible meridian while retaining its sectors", () => {
    const part = AutoMovieArchetypeShrub.part({ width: 1, height: 1, form: { stems: 4 }, massKg: 7 });
    const { covers, ...bare } = AutoMovieGeometryModel.expandPartGroups(part, (e) => assert.fail(e.reason));
    assert.ok(covers?.crown);
    const crown = shrubWeb(1);
    const lines = crown.lines.map((line, i) => i === 1 ? line.slice(1) : line);
    const compiler = new AutoMovieCompiler();
    try {
      const valid = readPartProducts(compiler, part);
      const bad = readPartProducts(compiler, { ...bare, webs: { crown: { ...crown, lines } } });
      assert.ok(bad.errors.some((error) => error.kind === "range" && error.value === 6 &&
        error.path.includes("crown") && error.path.endsWith("lines[1]")), JSON.stringify(bad.errors));
      assert.deepEqual(bad.solids, valid.solids);
    } finally {
      compiler.close();
    }
  });
  test("Tent keeps rigid, colliding flaps independent of drawn and yielding skins", () => {
    const tent = AutoMovieArchetypeTent.part({ massKg: 4 });
    assert.equal(tent.webs, undefined);
    const drawn = tent.uses.drawn!;
    assert.ok(drawn.part.type === "assembly");
    assert.equal(drawn.part.webs, undefined);
    const joins = { ...drawn.part.joins };
    for (const flap of ["frontLeftFlap", "frontRightFlap", "backLeftFlap", "backRightFlap"]) {
      const port = "joint/" + flap;
      joins[flap] = AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("tent", port), AutoMovieArchetypePart.ref(flap, port), [0, 90]);
    }
    const before = { ...tent, uses: {
      ...tent.uses, drawn: { ...drawn, part: { ...drawn.part, joins } },
    } };
    comparePreset(tent, before, { frontLeftFlap: 90 }, { frontLeftFlap: 91 });
    readPart(tent, (camp) => {
      assert.ok(Math.abs(camp.weigh().mass - 4) < 1e-8);
      assert.notDeepEqual(camp.port("frontLeftFlapEdge", { frontLeftFlap: 90 }).at,
        camp.port("frontLeftFlapEdge").at);
      camp.shifts("frontRightFlapEdge", { frontLeftFlap: 90 }, [0, 0, 0]);
    });
  });
});

describe("keeps the public surface of Growth presets", () => {
  test("Tree attaches an ordered row to the trunk and permits a bare trunk", () => {
    stockGroup("Growth", ["Tree", "Flower", "Fish", "Squid", "Jellyfish"], 9017);
    const trunk = AutoMovieArchetypeTree.part({ branches: 0 });
    assert.deepEqual(AutoMovieGeometryModel.expandPartGroups(trunk, (e) => assert.fail(e.reason)).controls, {});
    for (const branches of [1, 3]) {
      const part = AutoMovieArchetypeTree.part({ branches, dbh: 0.4, branchLength: 2, branchBend: 18 });
      const edges = Array.from({ length: branches }, (_, i) => {
        const id = "branch" + i + "Bend";
        return [id, "trunk", "joint/" + id, "branch" + i, "joint/" + id] as const;
      });
      const expanded = AutoMovieGeometryModel.expandPartGroups(part, (e) => assert.fail(e.reason));
      assert.deepEqual(Object.keys(expanded.controls!), edges.map(([id]) => id));
      readPart(part, (tree) => tree.stands("branch0Tip", [0, 2.2, 2.2]));
      comparePreset(part, directMounts(expanded, edges), { branch0Bend: 18 }, { branch0Bend: 19 });
    }
  });
  test("Flower carries the bow through three equal links", () => {
    const part = AutoMovieArchetypeFlower.part({ height: 0.5 });
    const edges = ["stem", "stemBend", "stemBend2", "stemBend3"].map((id, i) =>
      [id, i ? "stem" + (i - 1) : "ground", "joint/" + id, "stem" + i, "joint/" + id] as const);
    const product = comparePreset(part, directChild(part, "drawn", edges), { stemBend: 30 }, { stemBend: 31 });
    assert.equal(product.controls?.stemBend3, 30);
    assert.ok(Math.abs(product.weight!.mass - 0.00213) < 1e-8);
  });
  test("Fish keeps the fixed fins and both signed pectoral roots", () => {
    const fish = AutoMovieArchetypeFish.part({ finBeat: 25, pectoralLength: 0.05 });
    const expanded = AutoMovieGeometryModel.expandPartGroups(fish, (e) => assert.fail(e.reason));
    const before = directMounts(expanded, [
      ["bodyMount", "anchor", "bodyMount", "body", "base"],
      ["caudalMount", "body", "tail", "caudal", "base"],
      ["dorsalMount", "body", "dorsalMount", "dorsal", "base"],
      ["leftPectoral", "body", "leftPectoralRoot", "leftPectoral", "root"],
      ["rightPectoral", "body", "rightPectoralRoot", "rightPectoral", "root"],
    ]);
    const product = comparePreset(fish, before, { leftPectoral: 25 }, { leftPectoral: 26 });
    assert.ok(Math.abs(product.weight!.mass - 0.22) < 1e-8);
  });
  test("Squid keeps independent fin and limb roots as the count changes", () => {
    for (const arms of [0, 4]) {
      const squid = AutoMovieArchetypeSquid.part({ arms });
      const expanded = AutoMovieGeometryModel.expandPartGroups(squid, (e) => assert.fail(e.reason));
      const armNames = Array.from({ length: arms }, (_, i) => "arm" + (i + 1));
      const limbs = ["leftTentacle", "rightTentacle", ...armNames];
      const before = directMounts(expanded, [
        ["mantleMount", "root", "mantleAxis", "mantle", "opening"],
        ["headMount", "root", "headMount", "head", "front"],
        ["leftFin", "mantle", "leftFinRoot", "leftFin", "root"],
        ["rightFin", "mantle", "rightFinRoot", "rightFin", "root"],
        ...limbs.map((name) => [name, "head", name + "Root", name, "root"] as const),
      ]);
      const product = comparePreset(squid, before, { leftFin: -35 }, { leftFin: -36 });
      assert.deepEqual(Object.keys(expanded.controls!).filter((id) => id.startsWith("arm")).sort(), armNames);
      assert.deepEqual(Object.keys(product.controls!).filter((id) => id.startsWith("arm")).sort(), armNames);
      assert.ok(Math.abs(product.weight!.mass - 0.45) < 1e-8);
    }
  });
  test("rejects a fractional branch or arm count and keeps independent bodies", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const [field, part] of [
        ["branches", AutoMovieArchetypeTree.part({ branches: 1.5 })],
        ["arms", AutoMovieArchetypeSquid.part({ arms: 1.5 })],
        ["tentacleLinks", AutoMovieArchetypeJellyfish.part({ tentacleLinks: 1.5 })],
      ] as const) {
        const bad = readPartProducts(compiler, part);
        assert.ok(bad.errors.some((error) => error.kind === "range" &&
          error.value === 1.5 && error.path.endsWith("." + field)), JSON.stringify(bad.errors));
        assert.ok(Object.keys(bad.solids ?? {}).length > 0, field);
      }
    } finally {
      compiler.close();
    }
  });
  test("Jellyfish keeps the bell and a keyed strand as its length changes", () => {
    type Station = IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeTube.IStation, string>;
    for (const tentacleLinks of [1, 3]) {
      const part = AutoMovieArchetypeJellyfish.part({ tentacles: 1, arms: 0, tentacleLinks });
      readPart(part, (animal) => {
        animal.stands("tentacle1Root", [0.094, 0, 0]);
        animal.stands("tentacle1Tip", [0.094, 0, -0.45]);
      });
      const expanded = AutoMovieGeometryModel.expandPartGroups(part, (e) => assert.fail(e.reason));
      const use = expanded.uses.tentacle1!;
      assert.ok(use.part.type === "assembly");
      const tentacle = AutoMovieGeometryModel.expandPartGroups(use.part, (e) => assert.fail(e.reason));
      for (let i = 1; i <= tentacleLinks; ++i) {
        const link: IAutoMoviePartUse["part"] = tentacle.uses["link" + i]!.part;
        assert.ok(link.type === "leaf" && link.element.shape.type === "tube");
        const root: Station | undefined = link.element.shape.stations[0];
        const tip: Station | undefined = link.element.shape.stations[1];
        assert.ok(root && tip);
        assert.deepEqual(root.outer, { operator: "*", left: 0.25, right: 0.012 });
        assert.deepEqual(tip.outer, { operator: "*", left: 0.85, right: root.outer });
      }
      const strand = directChild({
        ...expanded,
        uses: { ...expanded.uses, tentacle1: { ...use, part: tentacle } },
      }, "tentacle1", Array.from({ length: tentacleLinks }, (_, i) => [
        i ? "tentacle1Link" + (i + 1) : "tentacle1",
        i ? "link" + i : "root", i ? "end" : "pivot", "link" + (i + 1), "top",
      ] as const));
      const before = directMounts(strand, [
        ["bellMount", "centre", "axis", "bell", "base"],
        ["tentacle1Mount", "bell", "tentacle1Root", "tentacle1", "base"],
      ]);
      const product = comparePreset(part, before, { contraction: 1 }, { contraction: 1.1 });
      const names = Array.from({ length: tentacleLinks }, (_, i) => i ? "tentacle1Link" + (i + 1) : "tentacle1");
      assert.deepEqual(Object.keys(expanded.controls!).filter((id) => id.startsWith("tentacle")).sort(), names);
      assert.deepEqual(Object.keys(product.controls!).filter((id) => id.startsWith("tentacle")).sort(), names);
      assert.ok(Math.abs(product.weight!.mass - 0.35) < 1e-8);
    }
  });
});

describe("keeps the public surface of Shell presets", () => {
  const panels = ["body", "back", "belly"].map((id) =>
    [id + "Mount", "object", "piece:" + id, id, "base"] as const);
  for (const name of ["Cello", "Violin"] as const)
    test(name + " carries a hollow rib and two openings on the belly alone", () => {
      stockGroup("Shell", ["Cello", "Violin"], 9018);
      const kg = name === "Cello" ? 4 : 0.45;
      const waist = name === "Cello" ? 0.24 : 0.11;
      const make = (across: number, depth: number) => {
        const build = { plate: 0.05, soundHole: { across, width: 0.04, length: 0.17 } };
        return name === "Cello" ? AutoMovieArchetypeCello.part({ kind: "cello", bodyDepth: depth, waist, build, kg })
          : AutoMovieArchetypeViolin.part({ rib: 0.9 * depth, waist, build, kg });
      };
      const base = name === "Cello" ? 0.11 : 0.034;
      for (const [across, depth] of [[0.32, base], [0.32, base + 0.002], [0.28, base + 0.002]] as const) {
        const part = make(across, depth);
        for (const [key, count] of [["body", 1], ["back", 0], ["belly", 2]] as const) {
          const leaf = part.uses[key]!.part;
          assert.ok(leaf.type === "leaf" && leaf.element.shape.type === "extrusion");
          const { holes, depth: thickness } = leaf.element.shape;
          assert.equal(holes?.length ?? 0, count);
          const expected = (key === "body" ? 0.9 : 0.05) * depth;
          assert.ok(typeof thickness === "number" && Math.abs(thickness - expected) < 1e-9, key);
          if (key === "belly")
            for (const [i, sign] of [1, -1].entries())
              assert.partialDeepStrictEqual(holes![i]![0], {
                center: { x: { operator: "+", left: sign * across * waist } },
              });
        }
        const product = comparePreset(part, directMounts(part, panels), {});
        assert.ok(Math.abs(product.weight!.mass - kg) < 1e-8);
      }
      const compiler = new AutoMovieCompiler();
      try {
        const outside = make(1.5, base);
        const bad = compareAt(compiler, outside, directMounts(outside, panels));
        assert.ok(bad.errors.some((error) => error.path.includes("belly")), JSON.stringify(bad.errors));
        assert.ok(Object.keys(bad.solids ?? {}).some((id) => id.includes("back")));
      } finally {
        compiler.close();
      }
    });
});

describe("keeps the public surface of Leaves presets", () => {
  test("Panel keeps the chosen jamb and independent opposite swings", () => {
    stockGroup("Leaves", ["Panel", "Window", "Door"], 9019);
    for (const [hingeSide, openingWidth, pivotX] of [
      ["left", 1, 0.478], ["left", 1.2, 0.578], ["right", 1.2, -0.578],
    ] as const) {
      const panel = AutoMovieArchetypePanel.pivot({ openingWidth, hingeSide });
      const before = directMounts(panel, [["swing", "frame", "jamb", "leaf", "hinge"]]);
      const product = comparePreset(panel, before, { swing: 110 }, { swing: 111 });
      const { x, y, z } = product.bounds!.size;
      assertTriple([x, y, z], [openingWidth, 2.09, 0.044], "closed panel");
      const probe = { ...panel, ports: { ...panel.ports, pivot: AutoMovieArchetypePart.ref("leaf", "hinge") } };
      readPart(probe, (p) => {
        assert.ok(p.sites().includes("push"));
        p.stands("pivot", [pivotX, 0.428, 0]);
        p.shifts("pivot", { swing: 90 }, [0, 0, 0]);
      });
    }
    const pair = AutoMovieArchetypePanel.doubleSwing({ swing: 80 });
    comparePreset(pair, directMounts(pair, [
      ["leftSwing", "install", "leftJamb", "leftLeaf", "hinge"],
      ["rightSwing", "install", "rightJamb", "rightLeaf", "hinge"],
    ]), { leftSwing: 80, rightSwing: -80 }, { rightSwing: -81 });
    const supplied = AutoMovieArchetypePart.use(AutoMovieArchetypePanel.leaf(), { slot: { demand: { mount: "guide" } } });
    assert.deepEqual(AutoMovieArchetypePanel.pivot({ leaf: supplied }).uses.leaf, supplied);
    assert.deepEqual(AutoMovieArchetypePanel.doubleSwing({ leftLeaf: supplied }).uses.leftLeaf, supplied);
    assert.equal(AutoMovieArchetypePanel.slide().joins.open?.type, "slide");
  });
  test("Door preserves the leaf and the slide alternative", () => {
    const part = AutoMovieArchetypeDoor.part({ hardware: "plate", swing: 80, hinge: "left" });
    comparePreset(part, directChild(part, "drawn", [
      ["hinge", "frame", "joint/hinge", "leaf", "joint/hinge"],
    ]), { hinge: 80 }, { hinge: 81 });
    assert.ok(AutoMovieArchetypeDoor.part({ kind: "sliding" }).controls?.slide);
  });
  test("rejects a negative door width and a sash travelling past the wall", () => {
    const compiler = new AutoMovieCompiler();
    try {
      for (const [part, field] of [
        [AutoMovieArchetypeDoor.part({ width: -0.5 }), "width"],
        [AutoMovieArchetypeWindow.part({ kind: "casement", swing: 250 }), "swing"],
      ] as const) {
        const bad = readPartProducts(compiler, part);
        assert.ok(bad.errors.some((error) => error.path.includes(field)), JSON.stringify(bad.errors));
      }
    } finally {
      compiler.close();
    }
  });
  test("Window keeps a casement hinge and a sliding sash", () => {
    const part = AutoMovieArchetypeWindow.part({ kind: "casement", swing: 80 });
    comparePreset(part, directChild(part, "drawn", [
      ["sash", "frame", "joint/sash", "sash", "joint/sash"],
    ]), { sash: 80 }, { sash: 81 });
    const slide = AutoMovieArchetypeWindow.part({ kind: "sliding" }).uses.drawn!.part;
    assert.ok(slide.type === "assembly" && slide.joins.sash?.type === "slide");
  });
});

describe("keeps the public surface of Rotor presets", () => {
  const mounts = [
    ["spin", "carrier", "bearing", "flange", "pivot"],
    ["pilotJoin", "flange", "pilotSeat", "pilot", "root"],
  ] as const;
  test("WheelModule keeps one axle as the ring and keyed spokes change", () => {
    stockGroup("Rotor", ["WheelModule"], 9020);
    const masses: number[] = [];
    for (const [spokes, outerRadius] of [[4, 0.35], [8, 0.35], [8, 0.4]] as const) {
      const wheel = AutoMovieArchetypeWheelModule.spokedRing({ spokes, outerRadius });
      const ring = wheel.uses.spokeRing!.part;
      assert.ok(ring.type === "assembly");
      assert.equal(ring.uses.spokes!.copies?.length, spokes);
      const ports = Object.fromEntries(Array.from({ length: spokes }, (_, i) => [
        "radial" + i, AutoMovieArchetypePart.ref("anchor", "spoke-" + i),
      ]));
      readPart({ ...ring, ports }, (rows) => {
        for (let i = 0; i < spokes; ++i) {
          const angle = 2 * Math.PI * i / spokes;
          assertTriple(rows.port("radial" + i).along,
            [Math.cos(angle), 0, -Math.sin(angle)], "spoke " + i);
        }
      });
      const part = AutoMovieArchetypeWheelModule.compose({ wheel, band: null });
      const before = directChild(part, "hub", mounts);
      const product = comparePreset(part, before, { spin: 90 });
      assert.equal(product.joints?.length, 1);
      masses.push(product.weight!.mass);
      assert.ok(Math.abs(product.bounds!.size.x - 2 * outerRadius) < 1e-8);
      readPart(part, (module) => {
        module.stands("mark", [outerRadius, 0.05, 0]);
        assertTriple(module.port("mark", { spin: 90 }).at, [0, 0.05, -outerRadius], "positive spin");
      });
    }
    // The same hub stays on the axle. Only four wooden spokes, then an annulus, are added.
    assert.ok(Math.abs(masses[1]! - masses[0]! - 4 * 0.26 * 0.02 ** 2 * 700) < 1e-8);
    assert.ok(Math.abs(masses[2]! - masses[1]! - Math.PI * (0.4 ** 2 - 0.35 ** 2) * 0.04 * 700) < 1e-8);
  });
  test("WheelModule reports a bore past the pilot clearance", () => {
    const fit = { spec: "iso-hub-40", clearance: [0, 0.0005] as const };
    const compiler = new AutoMovieCompiler();
    try {
      const read = (boreRadius: number) => {
        const part = AutoMovieArchetypeWheelModule.compose({
          hub: AutoMovieArchetypeWheelModule.hub({ fit }), wheel: AutoMovieArchetypeWheelModule.tyre({ boreRadius, fit }),
        });
        return compareAt(compiler, part, directChild(part, "hub", mounts));
      };
      assert.deepEqual(read(0.0204).errors, []);
      const bad = read(0.0206);
      assert.ok(bad.errors.some((error) => error.kind === "range" && error.path.length), JSON.stringify(bad.errors));
    } finally {
      compiler.close();
    }
  });
});
