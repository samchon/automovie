import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypePresentationTools } from "./AutoMovieArchetypePresentationTools";

const { REFERENCE } = AutoMovieArchetypePresentationTools;
const KINDS = [
  "whiteboardMarker",
  "whiteboardMarkerCap",
  "boardEraser",
  "laserPointer",
] as const;

const tool = (
  kind: AutoMovieArchetypePresentationTools.Kind,
  dimensions: Partial<
    Record<AutoMovieArchetypePresentationTools.Dimension, number>
  >,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypePresentationTools.create({
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  archetypeFamilyCompiler.model.compile(declaration).success;

describe("AutoMovieArchetypePresentationTools", (): void => {
  test("builds each kind from its reference layout", (): void => {
    for (const kind of KINDS)
      assert.ok(compiles(tool(kind, REFERENCE[kind])), kind);
  });

  test("reports the measures of another kind", (): void => {
    assert.ok(!compiles(tool("boardEraser", REFERENCE.laserPointer)));
  });

  test("reports a cap too short for the tip", (): void => {
    const cap = { ...REFERENCE.whiteboardMarkerCap, capLength: 0.007 };
    assert.ok(!compiles(tool("whiteboardMarkerCap", cap)));
  });
});
