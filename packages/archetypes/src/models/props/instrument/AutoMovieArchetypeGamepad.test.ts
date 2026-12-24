import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeGamepad } from "./AutoMovieArchetypeGamepad";

const reference = AutoMovieArchetypeGamepad.REFERENCE;

const gamepad = (
  dimensions: Readonly<
    Record<AutoMovieArchetypeGamepad.AuthoredDimension, number>
  >,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeGamepad.create({
    location: {
      file: "src/models/props/instrument/AutoMovieArchetypeGamepad.test.ts",
      line: 13,
      column: 3,
    },
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeGamepad", (): void => {
  test("builds from its reference layout", (): void => {
    assert.ok(compiles(gamepad(reference)));
  });

  test("reports sticks set wider than the body", (): void => {
    assertArchetypeFault(gamepad({ ...reference, stickSpread: 0.2 }), "leftRing stands");
  });

  test("reports a stick whose tilt brings its cap down into the body", (): void => {
    assert.ok(compiles(gamepad({ ...reference, stickTilt: 30 })));
    assertArchetypeFault(gamepad({ ...reference, stickTilt: 45 }), "leftCap enters");
  });

  test("lets a wide pad stand beside its stick, not only behind it", (): void => {
    const shallow = { ...reference, bodyDepth: 0.05 };
    assertArchetypeFault(gamepad({ ...shallow, stickSpread: 0.07 }), "leftRing enters");
    assert.ok(compiles(gamepad({ ...shallow, stickSpread: 0.05 })));
  });

  test("reports a button that sinks into the body", (): void => {
    assertArchetypeFault(
      gamepad({ ...reference, buttonTravel: 0.005 }),
      "A pressed button stays proud of the body.",
    );
  });
});
