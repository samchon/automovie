import type { IAutoMovieArchetypeError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IArchetypeCaptureFault } from "./IArchetypeCaptureFault";
import { noteFaults } from "./noteFaults";

const cause = (path: string): IAutoMovieArchetypeError["source"] => ({
  domain: "geometry", kind: "mesh", severity: "error", path,
  value: 0, expected: "a surface", reason: "no surface", fix: "Close it.",
});

const width: IAutoMovieArchetypeError = {
  domain: "archetype", kind: "parameter", severity: "error", archetype: "lamp", axis: "width",
  path: "width", value: 0, expected: "a width", reason: "It has no width.", fix: "State it.",
  feasible: { kind: "range", minimum: 1, maximum: 2, unit: "m" }, source: cause("shade"),
};

/** Findings at one path for one reason, each of which differs from the others in one field. */
const variants: readonly IAutoMovieArchetypeError[] = [
  width,
  { ...width, value: -1 },
  { ...width, value: null },
  { ...width, value: NaN },
  { ...width, value: [0] },
  { ...width, value: [0, 1] },
  { ...width, value: { 0: 0 } },
  { ...width, value: new Map([["width", 0]]) },
  { ...width, value: new Map([["width", 1]]) },
  { ...width, axis: "height" },
  { ...width, archetype: "torch" },
  { ...width, expected: "a wider lamp" },
  { ...width, fix: "Widen it." },
  { ...width, feasible: null },
  { ...width, feasible: { kind: "range", minimum: 1, maximum: 3, unit: "m" } },
  { ...width, source: cause("foot") },
  { ...width, location: { subject: "lamp" } },
];

test("findings that share a path and a reason stay apart in their order", (): void => {
  const faults: IArchetypeCaptureFault[] = [];
  const warned = variants.map((one): IAutoMovieArchetypeError => ({ ...one, severity: "warning" }));
  const [first, ...later] = variants;
  assert.equal(noteFaults("compile", { success: false, value: "body", errors: [first!], warnings: warned }, faults), "body");
  assert.equal(noteFaults("scene", { success: false, value: null, errors: later }, faults), null);
  assert.deepEqual(faults, [
    ...[first!, ...warned].map((finding) => ({ label: "compile", finding })),
    ...later.map((finding) => ({ label: "scene", finding })),
  ]);
});

test("a finding told again in every field is noted once", (): void => {
  const faults: IArchetypeCaptureFault[] = [];
  noteFaults("compile", { success: false, value: "body", errors: variants }, faults);
  const reversed = (one: IAutoMovieArchetypeError): IAutoMovieArchetypeError =>
    Object.assign({}, ...Object.entries(one).reverse().map(([name, value]) => ({ [name]: value })));
  // Copies and another order of the fields tell nothing new.
  noteFaults("scene", {
    success: false, value: "scene",
    errors: variants.filter(({ value }) => !(value instanceof Map)).map((one) => structuredClone(one)),
  }, faults);
  noteFaults("pose", { success: false, value: "pose", errors: variants.map(reversed) }, faults);
  assert.deepEqual(faults, variants.map((finding) => ({ label: "compile", finding })));
  assert.ok(faults.every(({ finding }, i) => finding === variants[i]));
});
