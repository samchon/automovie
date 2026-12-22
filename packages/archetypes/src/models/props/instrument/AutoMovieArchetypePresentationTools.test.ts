import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypePresentationTools } from "./AutoMovieArchetypePresentationTools";

const { REFERENCE } = AutoMovieArchetypePresentationTools;
const KINDS = ["whiteboardMarker", "boardEraser", "laserPointer"] as const;

const tool = (
  kind: AutoMovieArchetypePresentationTools.Kind,
  dimensions: Partial<
    Record<AutoMovieArchetypePresentationTools.Dimension, number>
  >,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypePresentationTools.create({
    location: {
      file: "src/models/props/instrument/AutoMovieArchetypePresentationTools.test.ts",
      line: 17,
      column: 3,
    },
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypePresentationTools", (): void => {
  test("builds each kind from its reference layout", (): void => {
    for (const kind of KINDS)
      assert.ok(compiles(tool(kind, REFERENCE[kind])), kind);
  });

  test("refuses the measures of another kind", (): void => {
    assert.ok(!compiles(tool("boardEraser", REFERENCE.laserPointer)));
  });

  test("refuses a cap too short for the tip", (): void => {
    const marker = { ...REFERENCE.whiteboardMarker, capLength: 0.009 };
    assert.ok(!compiles(tool("whiteboardMarker", marker)));
  });
});
