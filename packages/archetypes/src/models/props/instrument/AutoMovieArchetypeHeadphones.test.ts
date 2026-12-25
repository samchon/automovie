import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeHeadphones } from "./AutoMovieArchetypeHeadphones";

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;
const names = (nodes: readonly { readonly id: string }[] = []): string[] =>
  nodes.map(({ id }) => id).sort();

describe("AutoMovieArchetypeHeadphones", () => {
  test("carries its arms and cups on a band that widens", () => {
    for (const kind of ["overEar", "onEar"] as const) {
      const pair = AutoMovieArchetypeHeadphones.create({
        kind,
        ...AutoMovieArchetypeHeadphones.REFERENCE[kind],
        spread: 0.02,
      });
      assert.ok(compiles(pair));
      assert.deepEqual(names(pair.joints), [
        "cupSwivel",
        "cupSwivelRight",
        "headbandStretch",
        "headbandStretchRight",
      ]);
      assert.deepEqual(
        pair.joints?.filter(({ id }) => id.startsWith("cup")).map(({ rides }) => rides),
        ["headbandStretch", "headbandStretchRight"],
      );
    }
  });

  test("overrides pad form via pads and arm proportions via build", () => {
    const flatOver = AutoMovieArchetypeHeadphones.create({
      kind: "overEar",
      ...AutoMovieArchetypeHeadphones.REFERENCE.overEar,
      pads: "flat",
      build: { arm: 0.7, sleeve: 1.2 },
    });
    const ringOn = AutoMovieArchetypeHeadphones.create({
      kind: "onEar",
      ...AutoMovieArchetypeHeadphones.REFERENCE.onEar,
      pads: "ring",
    });
    assert.ok(compiles(flatOver));
    assert.ok(compiles(ringOn));
    assert.equal(flatOver.parts.find(({ id }) => id === "cushionLeft")?.shape.type, "cylinder");
    assert.equal(ringOn.parts.find(({ id }) => id === "cushionLeft")?.shape.type, "torus");
    const arm = flatOver.parts.find(({ id }) => id === "armLeft");
    assert.ok(arm && arm.shape.type === "strut");
    assert.deepEqual(arm.shape.radius, {
      operator: "*",
      left: 0.7,
      right: { dimension: "bandThickness" },
    });
  });
});
