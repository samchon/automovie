import assert from "node:assert/strict";
import { test } from "vitest";

import { buildLintConfig } from "../internal/lint/buildLintConfig";
import type { IWorkspaceMember } from "../internal/workspace/IWorkspaceMember";
import { createLintConfig } from "./createLintConfig";

test("import restrictions distinguish private paths from public or similarly named modules", (): void => {
  const restricted: (specifier: string) => boolean = restrictions(createLintConfig());
  for (const specifier of [
    "../packages/exchange",
    "../../packages/recovery/scripts/preparePhotoAssets",
    "../../../packages/human/src/internal/test/fixture",
    "../../packages/geometry/src",
    "../../packages/geometry/lib/index",
    "../../website/scripts",
    "../../../test/src/internal/skin/checkSkinReadback",
    "../../gallery/src",
    "../geometry/lib/index",
    "@automovie/geometry/src",
    "automovie/lib/internal",
  ])
    assert.ok(restricted(specifier), specifier);
  for (const specifier of [
    "../testing/helpers",
    "../test/fixtures",
    "../../gallery/GalleryAddress",
    "../geometry/library",
    "./src/local",
    "../src/internal/photo-training/trainFaceFit",
    "@automovie/gallery",
    "@automovie/gallery/checks",
    "@automovie/gallery/compute",
    "@automovie/host/executable",
    "@automovie/geometry",
    "automovie",
    "automovie/src-map",
    "another-package/lib",
  ])
    assert.ok(!restricted(specifier), specifier);
});

test("a published package reaches no private member by name or by path, and a private one may", (): void => {
  const members: IWorkspaceMember[] = [
    { name: "@unit/shape", folder: "packages/shape", pattern: "packages/*", private: false },
    { name: "@unit/bench", folder: "bench", pattern: "bench", private: true },
    { name: "site", folder: "site", pattern: "site", private: true },
  ];
  const shipped: (specifier: string) => boolean = restrictions(buildLintConfig(undefined, members, "packages/shape"));
  const own: (specifier: string) => boolean = restrictions(buildLintConfig(undefined, members, "site"));
  for (const name of ["@unit/bench", "@unit/bench/checks", "site"]) {
    assert.ok(shipped(name), name);
    assert.ok(!own(name), name);
  }
  assert.ok(!shipped("@unit/bench-press"));
  for (const file of ["../../../bench/src/index", "../../../site/scripts/run"]) {
    assert.ok(shipped(file), file);
    assert.ok(own(file), file);
  }
  const [, { elements, rules }]: [string, IElementTypes] =
    buildLintConfig(undefined, members, "packages/shape").rules!["boundaries/element-types"] as unknown as [string, IElementTypes];
  assert.deepEqual(rules, [
    { from: "package", disallow: ["private", "test"] },
    { from: "tool", disallow: ["private"] },
  ]);
  assert.deepEqual(
    elements.filter(({ type }: IElement): boolean => type === "private").map(({ pattern }: IElement): string => pattern),
    ["bench/**", "site/**"],
  );
});

test("deterministicPow restricts **= as an AssignmentExpression", (): void => {
  const rules: NonNullable<ReturnType<typeof createLintConfig>["rules"]> =
    createLintConfig({ deterministicPow: true }).rules!;
  const setting: unknown = rules["no-restricted-syntax"];
  const [, ...entries]: [string, ...ISyntaxRestriction[]] = setting as [string, ...ISyntaxRestriction[]];
  const selectors: string[] = entries.map((entry: ISyntaxRestriction): string => entry.selector);
  assert.ok(selectors.includes('AssignmentExpression[operator="**="]'));
  assert.ok(!selectors.includes('BinaryExpression[operator="**="]'));
});

/** Whether the config's import patterns refuse a specifier. */
function restrictions(config: ReturnType<typeof createLintConfig>): (specifier: string) => boolean {
  const setting: unknown = config.rules!["no-restricted-imports"];
  const [, options]: [string, IImportRestrictions] = setting as [string, IImportRestrictions];
  const patterns: RegExp[] = options.patterns.map(
    (item: IImportPattern): RegExp => new RegExp(item.regex, "iu"),
  );
  return (specifier: string): boolean => patterns.some((pattern: RegExp): boolean => pattern.test(specifier));
}

interface IElementTypes {
  elements: IElement[];
  rules: { from: string; disallow: string[] }[];
}

interface IElement {
  type: string;
  pattern: string;
}

interface IImportRestrictions {
  patterns: IImportPattern[];
}

interface IImportPattern {
  regex: string;
}

interface ISyntaxRestriction {
  selector: string;
  message: string;
}
