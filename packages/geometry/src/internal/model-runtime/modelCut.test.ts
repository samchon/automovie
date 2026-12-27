import type {
  IAutoMovieCompilerModel,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSection,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { familyFinding } from "../family/familyFinding";
import { createCachedModelHarness } from "../test/model/createCachedModelHarness";

test("cuts from each measured section once and returns its warnings before a missing section", (): void => {
  const first = { type: "section-height", section: "waist" } as const;
  const x = { at: 0, plus: { width: 1 } };
  const garment: IAutoMovieGarmentDeclaration = {
    type: "garment", id: "wrap", name: "wrap", seams: [], density: null,
    figures: [
      { id: "width", value: { type: "leastBy", values: [
        { by: first, value: { type: "section", section: "hip", arc: "frontLeft" } },
        { by: 2, value: first },
      ] } },
      { id: "level", value: first },
    ],
    pieces: [{ id: "front", grain: { x: 0, y: 1 }, runs: [
      { id: "bottom", from: { x: 0, y: 0 }, allowance: 0, opening: "rim" },
      { id: "right", from: { x, y: 0 }, allowance: 0, opening: "rim" },
      { id: "top", from: { x, y: 1 }, allowance: 0, opening: "rim" },
      { id: "left", from: { x: 0, y: 1 }, allowance: 0, opening: "rim" },
    ] }],
  };
  const calls: string[] = [];
  const sections = new Map<string, IAutoMovieGarmentSection>();
  const section = {
    center: { x: 0, y: 1, z: 0 }, frontLeft: 0.25, frontRight: 0.25, backLeft: 0.25, backRight: 0.25,
  };
  sections.set("waist", section);
  // Supply just the public dressing measurements. The installed model and
  // cut services read the local garment, order the queries and draft it.
  const product = (_source: unknown, { name }: IAutoMovieCompilerModel.ISection) => {
    calls.push(name);
    const value = sections.get(name);
    const note = familyFinding("section", "reference", [name], name, "Measured " + name, "Check the measurement.");
    return value
      ? { success: true as const, value, warnings: [{ ...note, severity: "warning" as const }] }
      : { success: false as const, value: null, errors: [{ ...note, reason: "Missing " + name }] };
  };
  const { view, services } = createCachedModelHarness(undefined, [{
    products: { dressing: ["section"] },
    install: () => () => ({ product: product as IAutoMovieCompilerModel["product"] }),
  }]);
  const demand = { type: "cut", dressing: { target: "dressing", id: "sizes" } } as const;
  const missing = view.product(garment, demand);
  assert.ok(!missing.success);
  assert.equal(missing.value, null);
  assert.deepEqual(calls, ["waist", "hip"]);
  assert.deepEqual(missing.errors.map(({ reason }) => reason), ["Missing hip"]);
  assert.deepEqual(missing.warnings?.map(({ reason }) => reason), ["Measured waist"]);
  assert.equal(services.get("garment.draft") ?? 0, 0);

  calls.length = 0;
  sections.set("hip", section);
  const cut = view.product(garment, demand);
  assert.ok(cut.success);
  assert.deepEqual(calls, ["waist", "hip"]);
  assert.deepEqual(cut.warnings?.map(({ reason }) => reason), ["Measured waist", "Measured hip"]);
  assert.equal(cut.value.outlines[0]!.grossArea, 0.25);
  assert.equal(services.get("garment.draft"), 1);
});
