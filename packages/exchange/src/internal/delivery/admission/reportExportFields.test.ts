import type { IAutoMovieExportOutcome, IAutoMovieSceneEnvironment } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ENVIRONMENT_FIELDS } from "./ENVIRONMENT_FIELDS";
import type { ExportFieldRules } from "./ExportFieldRules";
import { reportExportFields } from "./reportExportFields";

function report(environment: Partial<IAutoMovieSceneEnvironment>): [string, readonly string[]][] {
  return reportExportFields<IAutoMovieSceneEnvironment>(
    {
      image: null, background: null, intensity: 1, rotationDeg: 90, exposure: 1, toneMapping: "none",
      shadows: { enabled: false, type: "pcf" }, ...environment,
    },
    ENVIRONMENT_FIELDS,
    ["scene", "s", "environment"],
  ).map(({ feature, source }: IAutoMovieExportOutcome): [string, readonly string[]] => [feature, source]);
}

test("reportExportFields passes neutral values and joins fields of one address", (): void => {
  assert.deepEqual(report({}), []);
  assert.deepEqual(report({ image: "sky", background: { r: 0, g: 0, b: 0, a: 1, hex: null }, exposure: 2 }), [
    ["environment", ["scene", "s", "environment"]],
    ["exposure", ["scene", "s", "environment", "exposure"]],
  ]);
});

test("a table without an entry for a new field fails the type check", (): void => {
  interface IWindy { rain: number; wind?: number }
  // @ts-expect-error The table has no entry for `wind`.
  const rules: ExportFieldRules<IWindy> = { rain: null };
  assert.deepEqual(reportExportFields<IWindy>({ rain: 1 }, rules, []), []);
});
