import assert from "node:assert/strict";
import { test } from "vitest";

import { createLintConfig } from "./createLintConfig";

test("import restrictions distinguish private paths from public or similarly named modules", (): void => {
  const rules: NonNullable<ReturnType<typeof createLintConfig>["rules"]> =
    createLintConfig().rules!;
  const setting: unknown = rules["no-restricted-imports"];
  const [, options] = setting as [string, IImportRestrictions];
  const restrictions: RegExp[] = options.patterns.map(
    (item: IImportPattern): RegExp => new RegExp(item.regex, "iu"),
  );
  function restricted(specifier: string): boolean {
    return restrictions.some((pattern: RegExp): boolean => pattern.test(specifier));
  }
  for (const specifier of [
    "../packages/ingest",
    "../../website/build",
    "../test/fixtures",
    "../../gallery/src",
    "../core/lib/index",
    "@automovie/core/src",
    "automovie/lib/internal",
  ])
    assert.ok(restricted(specifier), specifier);
  for (const specifier of [
    "../testing/helpers",
    "../core/library",
    "./src/local",
    "@automovie/gallery/compute",
    "@automovie/core",
    "automovie",
    "automovie/src-map",
    "another-package/lib",
  ])
    assert.ok(!restricted(specifier), specifier);
});

interface IImportRestrictions {
  patterns: IImportPattern[];
}

interface IImportPattern {
  regex: string;
}
