import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeDeskMonitor } from "./AutoMovieArchetypeDeskMonitor";

const { single, dualStand } = AutoMovieArchetypeDeskMonitor.REFERENCE;

const monitor = (
  kind: AutoMovieArchetypeDeskMonitor.Kind,
  dimensions: Partial<Record<AutoMovieArchetypeDeskMonitor.Dimension, number>>,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeDeskMonitor.create({
    location: {
      file: "src/models/props/instrument/AutoMovieArchetypeDeskMonitor.test.ts",
      line: 14,
      column: 3,
    },
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeDeskMonitor", (): void => {
  test("builds each kind from its reference layout", (): void => {
    assert.ok(compiles(monitor("single", single)));
    assert.ok(compiles(monitor("dualStand", dualStand)));
  });

  test("reports a gap between screens on a single panel", (): void => {
    assert.ok(!compiles(monitor("single", dualStand)));
  });

  test("reports a pair without its gap", (): void => {
    assert.ok(!compiles(monitor("dualStand", single)));
  });
});
