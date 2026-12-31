import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IArchetypeMigrationDestination } from "./IArchetypeMigrationDestination";
import type { IArchetypeMigrationEntry } from "./IArchetypeMigrationEntry";
import type { IArchetypePublishedExport } from "./IArchetypePublishedExport";
import { compareArchetypeCatalogCoverage } from "./compareArchetypeCatalogCoverage";
import { discoverPublishedArchetypes } from "./discoverPublishedArchetypes";

describe("compareArchetypeCatalogCoverage parity guards", (): void => {
  const baseModule: string = "templates/vehicles/AutoMovieArchetypeWheelHub.ts";
  const baseExport: string = "AutoMovieArchetypeWheelHub";
  const target: string = "AC31:WheelHub";

  const baseFacts = {
    module: baseModule,
    exportName: baseExport,
    parameters: ["mass"],
    units: ["kg"],
    seedLaw: null,
    detailBehavior: "none",
    internalCallPaths: [],
    uses: {},
    sharedBuilder: null,
    expectedBehavior: "",
  } as const;

  const published = (
    method: string,
    overrides: Partial<IArchetypePublishedExport> = {},
  ): IArchetypePublishedExport => ({
    ...baseFacts,
    method,
    variants: ["default"],
    affordances: [],
    exportKind: "namespace",
    subpaths: ["."],
    bridges: [],
    aliases: [],
    ...overrides,
  });

  const entry = (
    method: string,
    overrides: Partial<IArchetypeMigrationEntry.IKept> = {},
  ): IArchetypeMigrationEntry.IKept => ({
    ...baseFacts,
    method,
    variants: ["default"],
    contactNames: ["mount", "fastenerMount", "liftMount"],
    controlNames: ["spin"],
    specialMotion: ["endless"],
    package: "archetypes",
    owner: "AC31",
    classification: "consolidated",
    target,
    reason: "",
    ...overrides,
  });

  for (const count of [8, 16]) {
    for (const rest of [true, false])
      test(`collects ${count} aliases and ${rest ? "tuple" : "union"} choices without prefix copies`, () => {
        const labels = Array.from({ length: count }, (_, i) => `item${i}`);
        const aliases = labels.map((label) => `Wheel_${label}`);
        const choices = labels.map((label) => `{ finishKind: "${label}" }`);
        const input = rest
          ? `...args: ${choices.map((choice) => `[part: ${choice}]`).join(" | ")}`
          : `part: ${choices.join(" | ")}`;
        const files = new Map([
          ["package.json", JSON.stringify({ publishConfig: { exports: { ".": { types: "./lib/index.d.ts" } } } })],
          ["src/index.ts", `export { Wheel, ${aliases.map((alias) => `Wheel as ${alias}`).join(", ")} } from "./models/Wheel";`],
          ["src/models/Wheel.ts", `export namespace Wheel { export function part(${input}) { return {}; } }`],
        ]);
        const set = Map.prototype.set;
        const indexOf = Array.prototype.indexOf;
        let prefixCopies = 0;
        let searches = 0;
        let graph: ReturnType<typeof discoverPublishedArchetypes>;
        try {
          Map.prototype.set = function (key: unknown, value: unknown) {
            if (key === "finishKind" && this.has(key))
              prefixCopies += this.get(key).length;
            return set.call(this, key, value);
          };
          Array.prototype.indexOf = function (item: unknown, start?: number) {
            if (typeof item === "string" && item.startsWith("Wheel_")) ++searches;
            return indexOf.call(this, item, start);
          };
          graph = discoverPublishedArchetypes({ read: (path) => files.get(path), readers: new Map() });
        } finally {
          Map.prototype.set = set;
          Array.prototype.indexOf = indexOf;
        }
        assert.equal(graph.entries.length, 1);
        const order = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
        assert.deepEqual(graph.entries[0]!.aliases, aliases.map((name) => name + ".part").sort(order));
        assert.deepEqual(graph.entries[0]!.variants, labels.map((name) => "finishKind=" + name).sort(order));
        assert.deepEqual({ prefixCopies, searches }, { prefixCopies: 0, searches: 0 });
      });

    test(`groups ${count} calls without copying earlier claims or builder names`, () => {
      const sharedBuilder = "buildHub";
      const methods = Array.from({ length: count }, (_, i) => `hub${i}`);
      const entries = methods.map((method) => published(method, { sharedBuilder }));
      const inventory = methods.map((method) => entry(method, { sharedBuilder }));
      let copied = 0;
      const set = Map.prototype.set;
      try {
        Map.prototype.set = function (key: unknown, value: unknown) {
          if ((key === sharedBuilder || key === target) && this.has(key) && Array.isArray(value))
            copied += this.get(key).length;
          return set.call(this, key, value);
        };
        const report = compareArchetypeCatalogCoverage({
          graph: { entries },
          baseline: { commit: "", calls: [] },
          inventory,
          destinations: [{ target, owner: "AC31", variants: ["default"], uses: [] }],
          fixtures: [],
        });
        assert.equal(report.added.length, count);
        assert.deepEqual(report.findings, []);
      } finally {
        Map.prototype.set = set;
      }
      assert.equal(copied, 0);
    });

    test(`matches ${count} replacement fixtures once with their own variant and role`, () => {
      const methods = Array.from({ length: count }, (_, i) => `hub${i}`);
      const entries = methods.map((method) => published(method));
      const inventory = methods.map((method) => entry(method, { target: `AC31:${method}` }));
      const destinations = inventory.map(({ target }) => ({
        target, owner: "AC31" as const, variants: ["default"], uses: [],
        variantObligations: { default: { contacts: ["mount"] } },
      }));
      let reads = 0;
      const fixtures = inventory.map(({ module, exportName, target }, i) => ({
        module, exportName, method: methods[i]!, variant: "default",
        get target() {
          ++reads;
          return target;
        },
        expectedAffordances: ["mount"],
        expectedContacts: i ? ["mount"] : [],
        expectedControls: i ? [] : ["mount"],
      }));
      const report = compareArchetypeCatalogCoverage({
        graph: { entries }, baseline: { commit: "", calls: [] }, inventory, destinations, fixtures,
      });
      assert.deepEqual(report.findings, [
        { kind: "lost-affordance", subject: "AC31:hub0", detail: "default:contact:mount" },
      ]);
      assert.equal(reads, count);
    });
  }

  test("a field must be recorded for each call that accepts it", () => {
    const report = compareArchetypeCatalogCoverage({
      graph: { entries: [published("create"), published("part", { parameters: ["mass", "width"] })] },
      baseline: { commit: "", calls: [] },
      inventory: [entry("create", { parameters: ["mass", "width"] }), entry("part")],
      destinations: [{ target, owner: "AC31", variants: ["default"], uses: [] }],
      fixtures: [],
    });
    assert.deepEqual(report.findings, [
      { kind: "omitted-input", subject: `${baseModule}#${baseExport}.part`, detail: "width" },
    ]);
  });

  test("distinguishes a grouped reader from a sibling serving the same destination", () => {
    const path = "packages/motions/src/hub.ts";
    const uses = { motions: [path] };
    const compare = (reader: boolean, recorded: boolean) => compareArchetypeCatalogCoverage({
      graph: { entries: [published("create"), published("part", { uses: reader ? uses : {} })] },
      baseline: { commit: "", calls: [] },
      inventory: [entry("create"), entry("part", { uses: recorded ? uses : {} })],
      destinations: [{ target, owner: "AC31", variants: ["default"], uses: ["motions"] }],
      fixtures: [],
    }).findings;
    assert.deepEqual(compare(true, true), []);
    assert.deepEqual(compare(true, false), [{ kind: "omitted-use", subject: target, detail: "motions" }]);
    assert.deepEqual(compare(false, false), [{ kind: "unclaimed-use", subject: target, detail: "motions" }]);
    const stale = compareArchetypeCatalogCoverage({
      graph: { entries: [published("create"), published("part", { uses })] },
      baseline: { commit: "", calls: [] },
      inventory: [entry("create", { uses }), entry("part")],
      destinations: [{ target, owner: "AC31", variants: ["default"], uses: ["motions"] }],
      fixtures: [],
    });
    assert.deepEqual(stale.findings, [
      { kind: "omitted-use", subject: `${baseModule}#${baseExport}.part`, detail: path },
    ]);
  });

  test("rejects unrecorded live external readers and preflights retiring symbols before deletion", (): void => {
    const createCall: IArchetypePublishedExport = published("create", {
      affordances: ["mount", "fastenerMount", "liftMount", "spin"],
      uses: { motions: ["packages/motions/src/hub.ts"] },
    });
    const partCall: IArchetypePublishedExport = published("part", {
      uses: { website: ["website/src/hub.ts"] },
    });

    // Live reader `website` is absent from both inventory and destination.
    const liveGap = compareArchetypeCatalogCoverage({
      graph: { entries: [createCall, partCall] },
      baseline: {
        commit: "",
        calls: [
          {
            module: baseModule,
            exportName: baseExport,
            method: "create",
            variants: ["default"],
          },
        ],
      },
      inventory: [
        entry("create", { uses: { motions: ["packages/motions/src/hub.ts"] } }),
        entry("part", { contactNames: [], controlNames: [] }),
      ],
      destinations: [
        { target, owner: "AC31", variants: ["default"], uses: ["motions"] },
      ],
      fixtures: [],
    });
    assert.deepEqual(liveGap.findings, [
      { kind: "missing-use", subject: target, detail: "website" },
      { kind: "omitted-use", subject: target, detail: "website" },
    ]);

    // Preflight excluding retiring create symbol catches missing controls even while create is still live.
    const preflight = compareArchetypeCatalogCoverage({
      graph: { entries: [createCall, published("part")] },
      baseline: {
        commit: "",
        calls: [
          {
            module: baseModule,
            exportName: baseExport,
            method: "create",
            variants: ["default"],
          },
        ],
      },
      inventory: [
        entry("create", { uses: { motions: ["packages/motions/src/hub.ts"] } }),
        entry("part", { contactNames: [], controlNames: [] }),
      ],
      destinations: [
        { target, owner: "AC31", variants: ["default"], uses: ["motions"] },
      ],
      fixtures: [
        {
          module: baseModule,
          exportName: baseExport,
          method: "part",
          target,
          variant: "default",
          expectedAffordances: ["fastenerMount", "liftMount", "mount", "spin"],
          // A contact/port named `spin` must NOT satisfy a removed `spin` control.
          expectedContacts: ["fastenerMount", "liftMount", "mount", "spin"],
          expectedControls: [],
        },
      ],
      retiring: [`${baseModule}#${baseExport}.create`],
    });
    assert.deepEqual(preflight.findings, [
      { kind: "lost-affordance", subject: target, detail: "spin" },
    ]);
  });

  test("keeps retiring readers visible and requires explicit roles for each surviving name", () => {
    const retiring = published("create", {
      uses: { website: ["website/src/reader.ts"] },
    });
    const part = published("part");
    const report = compareArchetypeCatalogCoverage({
      graph: { entries: [retiring, part] },
      baseline: { commit: "", calls: [retiring] },
      inventory: [
        entry("create", { contactNames: ["mount"] }),
        entry("part", { contactNames: [], controlNames: [] }),
      ],
      destinations: [{ target, owner: "AC31", variants: ["default"], uses: [] }],
      fixtures: [{
        ...part,
        method: "part",
        target,
        variant: "default",
        expectedAffordances: ["mount", "spin"],
      }],
      retiring: [`${baseModule}#${baseExport}.create`],
    });
    assert.deepEqual(report.findings, [
      { kind: "lost-affordance", subject: target, detail: "mount" },
      { kind: "lost-affordance", subject: target, detail: "spin" },
      { kind: "missing-use", subject: target, detail: "website" },
      { kind: "omitted-use", subject: target, detail: "website" },
    ]);
  });

  test("checks a live part's variant roles independently of the old producer", () => {
    const create = published("create");
    const part = published("part");
    const report = compareArchetypeCatalogCoverage({
      graph: { entries: [create, part] },
      baseline: { commit: "", calls: [create] },
      inventory: [entry("create"), entry("part", { contactNames: [], controlNames: [] })],
      destinations: [{
        target, owner: "AC31", variants: ["default"], uses: [],
        variantObligations: { default: { controls: ["spin"] } },
      }],
      fixtures: [
        { ...create, method: "create", target, variant: "default", expectedAffordances: ["spin"], expectedControls: ["spin"] },
        { ...part, method: "part", target, variant: "default", expectedAffordances: ["spin"], expectedContacts: ["spin"] },
      ],
    });
    assert.deepEqual(report.findings, [
      { kind: "lost-affordance", subject: target, detail: "default:control:spin" },
    ]);
  });

  test("enforces per-variant role obligations and explicit witnessed variant equivalents", (): void => {
    const walkerModule: string = "templates/props/AutoMovieArchetypeWalker.ts";
    const walkerExport: string = "AutoMovieArchetypeWalker";
    const walkerTarget: string = "AC37:Walker";
    const walkerVariants: readonly string[] = [
      "sizes=published",
      "sizes=specimen",
      "variant=rollator",
      "variant=standard",
    ];
    const createEntry: IArchetypeMigrationEntry.IKept = {
      ...baseFacts,
      module: walkerModule,
      exportName: walkerExport,
      method: "create",
      variants: walkerVariants,
      contactNames: ["leftGrip", "rightGrip", "seat", "tip"],
      controlNames: ["leftFold", "seatFold"],
      specialMotion: ["hinge"],
      package: "archetypes",
      owner: "AC37",
      classification: "replaced",
      target: walkerTarget,
      reason: "",
    };
    const partEntry: IArchetypeMigrationEntry.IKept = {
      ...createEntry,
      method: "part",
      variants: ["variant=rollator", "variant=standard"],
      parameters: ["variant", "width", "height"],
      contactNames: [],
      controlNames: [],
      classification: "consolidated",
    };
    const partLive: IArchetypePublishedExport = published("part", {
      module: walkerModule,
      exportName: walkerExport,
      variants: ["variant=rollator", "variant=standard"],
      parameters: ["variant", "width", "height"],
    });

    const destinationBase: IArchetypeMigrationDestination = {
      target: walkerTarget,
      owner: "AC37",
      variants: walkerVariants,
      uses: [],
      variantObligations: {
        "variant=rollator": {
          contacts: ["seat"],
          controls: ["seatFold"],
        },
      },
    };

    // Putting rollator's `seat` and `seatFold` onto the `standard` fixture fails the per-variant obligation,
    // and missing witnessed equivalents for sizes=published/specimen fails lost-variant.
    const failed = compareArchetypeCatalogCoverage({
      graph: { entries: [partLive] },
      baseline: {
        commit: "",
        calls: [
          {
            module: walkerModule,
            exportName: walkerExport,
            method: "create",
            variants: walkerVariants,
          },
        ],
      },
      inventory: [createEntry, partEntry],
      destinations: [destinationBase],
      fixtures: [
        {
          module: walkerModule,
          exportName: walkerExport,
          method: "part",
          target: walkerTarget,
          variant: "variant=standard",
          expectedAffordances: ["leftFold", "leftGrip", "rightGrip", "seat", "seatFold", "tip"],
          expectedContacts: ["leftGrip", "rightGrip", "seat", "tip"],
          expectedControls: ["leftFold", "seatFold"],
        },
      ],
    });
    assert.deepEqual(failed.findings, [
      {
        kind: "lost-affordance",
        subject: walkerTarget,
        detail: "variant=rollator:contact:seat",
      },
      {
        kind: "lost-affordance",
        subject: walkerTarget,
        detail: "variant=rollator:control:seatFold",
      },
      { kind: "lost-variant", subject: walkerTarget, detail: "sizes=published" },
      { kind: "lost-variant", subject: walkerTarget, detail: "sizes=specimen" },
    ]);

    // Adding the rollator fixture and explicit witnessed equivalents backed by kept parameters passes.
    const passed = compareArchetypeCatalogCoverage({
      graph: { entries: [partLive] },
      baseline: {
        commit: "",
        calls: [
          {
            module: walkerModule,
            exportName: walkerExport,
            method: "create",
            variants: walkerVariants,
          },
        ],
      },
      inventory: [createEntry, partEntry],
      destinations: [
        {
          ...destinationBase,
          variantEquivalents: {
            "sizes=published": {
              replacement: "variant=standard",
              witness: "Default part parameters use published reference sizes without a sizes tag.",
            },
            "sizes=specimen": {
              replacement: "width",
              witness: "Author-supplied dimensions are passed directly as optional part parameters.",
            },
          },
        },
      ],
      fixtures: [
        {
          module: walkerModule,
          exportName: walkerExport,
          method: "part",
          target: walkerTarget,
          variant: "variant=standard",
          expectedAffordances: ["leftFold", "leftGrip", "rightGrip", "tip"],
          expectedContacts: ["leftGrip", "rightGrip", "tip"],
          expectedControls: ["leftFold"],
        },
        {
          module: walkerModule,
          exportName: walkerExport,
          method: "part",
          target: walkerTarget,
          variant: "variant=rollator",
          expectedAffordances: ["leftGrip", "rightGrip", "seat", "seatFold", "tip"],
          expectedContacts: ["leftGrip", "rightGrip", "seat", "tip"],
          expectedControls: ["seatFold"],
        },
      ],
    });
    assert.deepEqual(passed.findings, []);
  });

  test("discovers aliased internal readers and PRODUCERS getter references without counting comments", (): void => {
    const files: ReadonlyMap<string, string> = new Map([
      [
        "package.json",
        JSON.stringify({
          publishConfig: {
            exports: { ".": { types: "./lib/index.d.ts" } },
          },
        }),
      ],
      [
        "src/index.ts",
        'export { AutoMovieArchetypeWheelHub } from "./templates/vehicles/AutoMovieArchetypeWheelHub";\nexport { AutoMovieArchetypeCart } from "./templates/vehicles/AutoMovieArchetypeCart";\n',
      ],
      [
        "src/templates/vehicles/AutoMovieArchetypeWheelHub.ts",
        "export namespace AutoMovieArchetypeWheelHub { export function create() { return {}; } export function part() { return {}; } }",
      ],
      [
        "src/templates/vehicles/AutoMovieArchetypeCart.ts",
        'import { AutoMovieArchetypeWheelHub } from "./AutoMovieArchetypeWheelHub";\nexport namespace AutoMovieArchetypeCart { export const PRODUCERS = { get hub() { return AutoMovieArchetypeWheelHub.create; } }; export function create() { return {}; } }',
      ],
    ]);
    const readers: ReadonlyMap<string, string> = new Map([
      [
        "packages/archetypes/src/templates/vehicles/AutoMovieArchetypeCart.ts",
        files.get("src/templates/vehicles/AutoMovieArchetypeCart.ts")!,
      ],
      [
        "packages/archetypes/src/executable/internal/landCaptureDetails.ts",
        'import { AutoMovieArchetypeWheelHub as WheelHub } from "../../templates/vehicles/AutoMovieArchetypeWheelHub";\nexport const run = () => WheelHub.create();',
      ],
      [
        "packages/motions/src/aliased.ts",
        'import { AutoMovieArchetypeCart as Cart } from "@automovie/archetypes";\nexport const run = () => Cart.PRODUCERS.hub();',
      ],
      [
        "packages/motions/src/commentOnly.ts",
        "// AutoMovieArchetypeWheelHub.create()\nexport const x = 1;",
      ],
    ]);
    const graph = discoverPublishedArchetypes({
      read: (path) => files.get(path),
      readers,
    });
    const hubCreate = graph.entries.find(
      (e) => e.exportName === "AutoMovieArchetypeWheelHub" && e.method === "create",
    );
    assert.ok(hubCreate !== undefined);
    assert.deepEqual(hubCreate.internalCallPaths, [
      "src/executable/internal/landCaptureDetails.ts",
      "src/templates/vehicles/AutoMovieArchetypeCart.ts",
    ]);
    assert.deepEqual(hubCreate.uses, {
      motions: ["packages/motions/src/aliased.ts"],
    });
  });
});
