import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeAccessHardware } from "./AutoMovieArchetypeAccessHardware";

const { REFERENCE } = AutoMovieArchetypeAccessHardware;
const KINDS = ["key", "keycard", "accessKeypad", "doorbell"] as const;

const hardware = (
  kind: AutoMovieArchetypeAccessHardware.Kind,
  dimensions: Partial<
    Record<AutoMovieArchetypeAccessHardware.Dimension, number>
  >,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeAccessHardware.create({
    location: {
      file: "src/models/architecture/interior/AutoMovieArchetypeAccessHardware.test.ts",
      line: 17,
      column: 3,
    },
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeAccessHardware", (): void => {
  test("builds each kind from its reference layout", (): void => {
    for (const kind of KINDS)
      assert.ok(compiles(hardware(kind, REFERENCE[kind])), kind);
  });

  test("reports the measures of another kind", (): void => {
    assert.ok(!compiles(hardware("key", REFERENCE.keycard)));
  });

  test("reports a key that sinks into the plate", (): void => {
    assert.ok(
      !compiles(
        hardware("accessKeypad", { ...REFERENCE.accessKeypad, travel: 0.005 }),
      ),
    );
  });
});
