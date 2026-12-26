import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeKeyRing } from "./AutoMovieArchetypeKeyRing";

const reference = AutoMovieArchetypeKeyRing.REFERENCE;

const bunch = (
  params: Omit<AutoMovieArchetypeKeyRing.IParams, "location">,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeKeyRing.create({
    ...params,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeKeyRing", (): void => {
  test("hangs as many keys as it is given, each on its own hinge", (): void => {
    for (const keyCount of [1, 3, 5]) {
      const ring = bunch({ ...reference, keyCount });
      assert.ok(compiles(ring));
      assert.equal(ring.joints?.length, keyCount);
    }
  });

  test("reports a wire thicker than the bow's hole", (): void => {
    assert.ok(!compiles(bunch({ ...reference, keyCount: 3, wireDiameter: 0.007 })));
  });

  test("reports more keys than one turn of the ring holds", (): void => {
    assert.ok(compiles(bunch({ ...reference, keyCount: 18 })));
    assert.ok(!compiles(bunch({ ...reference, keyCount: 19 })));
  });

  test("hangs thicker keys when they stand further apart", (): void => {
    const thick = { ...reference, keyCount: 3, keyThickness: 0.004 };
    assert.ok(!compiles(bunch(thick)));
    assert.ok(compiles(bunch({ ...thick, keyStep: 40 })));
  });
  test("reports keys that meet only when both swing the same way", (): void => {
    const near = { ...reference, keyCount: 3, keyStep: 12 };
    assert.ok(!compiles(bunch(near)));
    assert.ok(compiles(bunch({ ...near, swingTravel: 20 })));
  });

  test("reports keys too thick to hang side by side, but not one alone", (): void => {
    assert.ok(!compiles(bunch({ ...reference, keyCount: 3, keyThickness: 0.004 })));
    assert.ok(compiles(bunch({ ...reference, keyCount: 1, keyThickness: 0.004 })));
  });

  test("accepts explicit bladeRoot and cornerRadius measurements", (): void => {
    const built = compiler.model.compile(
      bunch({
        ...reference,
        keyCount: 2,
        keyStep: 40,
        bladeRoot: 0.0012,
        cornerRadius: 0.005,
      }),
    );
    assert.ok(built.success);
    assert.equal(built.value.model.dimensions.bladeRoot, 0.0012);
    assert.equal(built.value.model.dimensions.cornerRadius, 0.005);
  });
});
