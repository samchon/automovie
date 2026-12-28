import assert from "node:assert/strict";
import { test, vi } from "vitest";
import { Document, parse, YAMLParseError } from "yaml";

import { completeScaffoldWorkspace } from "./completeScaffoldWorkspace";

const CATALOGS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  automovie: {
    "@automovie/compiler": "^3.0.0",
    "@automovie/motions": "^3.0.0",
  },
  default: { three: "^0.180.0" },
};

test("workspace completion keeps the original anchor users and default catalog", () => {
  const source: string = [
    '# dependency pins',
    'catalog:',
    '  yaml: "^2.7.0"',
    'catalogs: &all',
    '  automovie: &sdk',
    '    "@automovie/compiler": "2.1.0"',
    '  separate: *sdk',
    'overrides: *sdk',
    'snapshot: *all',
    '',
  ].join("\n");
  const completed: string = completeScaffoldWorkspace(
    source,
    CATALOGS,
    () => new Map(),
  );
  const originalSdk: Record<string, string> = { "@automovie/compiler": "2.1.0" };
  const parsed: unknown = parse(completed);
  assert.ok(completed.includes('# dependency pins'));
  assert.deepEqual(parsed, {
    catalog: { yaml: "^2.7.0", three: "^0.180.0" },
    catalogs: {
      automovie: { ...originalSdk, "@automovie/motions": "^3.0.0" },
      separate: originalSdk,
    },
    overrides: originalSdk,
    snapshot: { automovie: originalSdk, separate: originalSdk },
  });
});

test("workspace completion resolves only unowned SDK siblings and preserves a no-op byte for byte", () => {
  const source: string = [
    "catalogs:",
    "  automovie:",
    '    "@automovie/compiler": link:../sdk/compiler',
    "overrides:",
    '  "@automovie/motions": "2.0.0"',
    '  "@automovie/assets": link:../shared/assets',
    "  automovie: file:../launcher/cli",
    "",
  ].join("\r\n");
  const catalogs: typeof CATALOGS = {
    automovie: {
      ...CATALOGS.automovie,
      "@automovie/viewer": "^3.0.0",
      automovie: "^3.0.0",
    },
  };
  const asked: (readonly string[])[] = [];
  const completed: string = completeScaffoldWorkspace(
    source,
    catalogs,
    (specifiers: readonly string[]): ReadonlyMap<string, string> => {
      asked.push(specifiers);
      return new Map([
        ["@automovie/viewer", "link:../sdk/viewer"],
        ["@automovie/motions", "link:../sdk/motions"],
        ["automovie", "link:../sdk/cli"],
      ]);
    },
  );
  const parsed: unknown = parse(completed);
  // Only the SDK's own packages lead to siblings, and one search serves all.
  assert.deepEqual(asked, [
    ["link:../sdk/compiler", "2.0.0", "file:../launcher/cli"],
  ]);
  assert.deepEqual(parsed, {
    catalogs: {
      automovie: {
        "@automovie/compiler": "link:../sdk/compiler",
        "@automovie/motions": "^3.0.0",
        "@automovie/viewer": "link:../sdk/viewer",
        automovie: "^3.0.0",
      },
    },
    overrides: {
      "@automovie/motions": "2.0.0",
      "@automovie/assets": "link:../shared/assets",
      automovie: "file:../launcher/cli",
    },
  });
  const unchanged: string = completed.replaceAll("\n", "\r\n");
  assert.equal(
    completeScaffoldWorkspace(unchanged, catalogs, () => {
      assert.fail("A complete workspace has no unowned entries to resolve.");
    }),
    unchanged,
  );
});

test("workspace completion refuses malformed YAML or catalog mappings before resolution", () => {
  const refuseLookup = (): never => {
    assert.fail("Malformed settings must be refused before lookup.");
  };
  assert.throws(
    () => completeScaffoldWorkspace("catalogs: [\n", CATALOGS, refuseLookup),
    YAMLParseError,
  );
  const malformed: readonly [string, RegExp][] = [
    ["catalogs: []\n", /catalogs must be a mapping/u],
    ["catalogs: { automovie: false }\n", /catalogs\.automovie must be a mapping/u],
    ["overrides: false\n", /overrides must be a mapping/u],
  ];
  for (const [source, reason] of malformed)
    assert.throws(
      () => completeScaffoldWorkspace(source, CATALOGS, refuseLookup),
      reason,
    );
});

test("converts the YAML document to JavaScript once when adding a member", () => {
  const source: string = "packages:\n  - movies/*\n";
  const toJS = vi.spyOn(Document.prototype, "toJS");
  try {
    const completed: string = completeScaffoldWorkspace(
      source,
      CATALOGS,
      () => new Map(),
      "films/short",
    );
    assert.equal(toJS.mock.calls.length, 1);
    const parsed = parse(completed) as { packages: string[] };
    assert.deepEqual(parsed.packages, ["movies/*", "films/short"]);
  } finally {
    toJS.mockRestore();
  }
});
