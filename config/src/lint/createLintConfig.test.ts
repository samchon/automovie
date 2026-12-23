import assert from "node:assert/strict";
import { test } from "vitest";

import { createLintConfig } from "./createLintConfig";

test("import restrictions distinguish private paths from public or similarly named modules", (): void => {
  const rules: NonNullable<ReturnType<typeof createLintConfig>["rules"]> =
    createLintConfig().rules!;
  const setting: unknown = rules["no-restricted-imports"];
  const [, options]: [string, IImportRestrictions] = setting as [string, IImportRestrictions];
  const restrictions: RegExp[] = options.patterns.map(
    (item: IImportPattern): RegExp => new RegExp(item.regex, "iu"),
  );
  function restricted(specifier: string): boolean {
    return restrictions.some((pattern: RegExp): boolean => pattern.test(specifier));
  }
  for (const specifier of [
    "../packages/exchange",
    "../../packages/recovery/scripts/preparePhotoAssets",
    "../../../packages/human/src/internal/test/fixture",
    "../../packages/geometry/src",
    "../../packages/geometry/lib/index",
    "../../website/scripts",
    "../test/fixtures",
    "../../gallery/src",
    "../geometry/lib/index",
    "@automovie/geometry/src",
    "automovie/lib/internal",
  ])
    assert.ok(restricted(specifier), specifier);
  for (const specifier of [
    "../testing/helpers",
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

test("deterministicPow restricts **= as an AssignmentExpression", (): void => {
  const rules: NonNullable<ReturnType<typeof createLintConfig>["rules"]> =
    createLintConfig({ deterministicPow: true }).rules!;
  const setting: unknown = rules["no-restricted-syntax"];
  const [, ...entries]: [string, ...ISyntaxRestriction[]] = setting as [string, ...ISyntaxRestriction[]];
  const selectors: string[] = entries.map((entry: ISyntaxRestriction): string => entry.selector);
  assert.ok(selectors.includes('AssignmentExpression[operator="**="]'));
  assert.ok(!selectors.includes('BinaryExpression[operator="**="]'));
});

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
