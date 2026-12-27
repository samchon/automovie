import assert from "node:assert/strict";

import type { IAutoMovieHumanError, IAutoMovieHumanParameters } from "@automovie/interface";
import { test } from "vitest";

import { createHumanParameterExample } from "../test/people/createHumanParameterExample";
import { replayHumanParameters } from "./replayHumanParameters";
import { resolveHumanParameters } from "./resolveHumanParameters";

const PRIOR = { type: "mass", ageYears: 34, massKg: 68 } as const;

function person(): IAutoMovieHumanParameters {
  const input = createHumanParameterExample();
  return {
    body: { ageYears: 34, anatomy: { sex: "female", stature: 1690 } },
    head: { ...input.head, mandibularWidth: 86 },
  };
}

function observed(warnings: readonly IAutoMovieHumanError[] = []): string[] {
  return warnings.filter(({ path }) => path.startsWith("$.head.")).map(({ path, severity, value }) =>
    `${path} ${severity} ${value}`);
}

test.each([false, true])("replays the same observation once with a design present: %s", (design) => {
  const input = person();
  const source: IAutoMovieHumanParameters = design
    ? { ...input, design: { targets: [{ name: "noseProjection", mm: 17 }] } } : input;
  const before = structuredClone(source);
  const result = resolveHumanParameters(source, PRIOR);
  assert.ok(result.success);
  const { author, estimate } = result.value;
  assert.deepEqual(observed(result.warnings), ["$.head.mandibularWidth warning 86"]);
  assert.deepEqual(source, before);
  assert.equal(author.parameters.head.mandibularWidth, 86);
  const again = replayHumanParameters(author.identity, estimate.identity);
  assert.ok(again.success);
  assert.deepEqual(observed(again.warnings), observed(result.warnings));
  assert.deepEqual(again.value.parameters, result.value.parameters);
});

test("an invalid survey mass leaves the author's jaw observation a warning", () => {
  const result = resolveHumanParameters(person(), { ...PRIOR, massKg: 0 });
  assert.equal(result.success, false);
  assert.ok(result.errors.some(({ path }) => path === "$.prior.massKg"));
  assert.ok(result.errors.every(({ path }) => path !== "$.head.mandibularWidth"));
  assert.deepEqual(observed(result.warnings), ["$.head.mandibularWidth warning 86"]);
});
