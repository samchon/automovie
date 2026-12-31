import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelReader,
  IAutoMoviePart,
  IAutoMoviePartModel,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { asPartCase } from "../../../executable/cases/internal/asPartCase";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/**
 * Compile one model and read its parts and sites in any state of its joints.
 *
 * `site` gives a site's origin in the model's frame, `affordance` its published
 * record and `line` a taut line's ends and length; each fails on an id the model
 * does not have. Tables and sites are prepared on demand unless supplied in
 * `options`, so callers that only read `model`, `affordance`, `site` or `extent`
 * do not eagerly prepare unused `gap`/`span` tables.
 */
export function prepareArchetype<Id extends string = string, Dimension extends string = string>(
  declaration: IAutoMovieModelDeclaration<Id, Dimension> | IAutoMoviePartModel | IAutoMoviePart,
  options?: {
    readonly tables?: IAutoMovieModelReader.IPreparation["tables"];
    readonly sites?: readonly string[];
  },
) {
  const publication = requireArchetypeFixture(
    archetypeFamilyCompiler.model.compile(
      declaration.type === "leaf" ||
        declaration.type === "frame" ||
        declaration.type === "import" ||
        declaration.type === "assembly"
        ? asPartCase("case", declaration)
        : declaration,
    ),
  );
  const { model } = publication;
  const allSites = (): readonly string[] =>
    model.affordances.map(({ id }) => id);
  let fullReader: IAutoMovieModelReader | undefined;
  let poseReader: IAutoMovieModelReader | undefined;
  let spanReader: IAutoMovieModelReader | undefined;
  const readFull = (): IAutoMovieModelReader => {
    fullReader ??= requireArchetypeFixture(
      archetypeFamilyCompiler.model.prepare(publication, {
        tables: options?.tables ?? ["pose", "extent", "gap", "span"],
        sites: options?.sites ?? allSites(),
      }),
    );
    return fullReader;
  };
  const readPose = (): IAutoMovieModelReader => {
    if (fullReader && (!options?.tables || options.tables.includes("pose")))
      return fullReader;
    poseReader ??= requireArchetypeFixture(
      archetypeFamilyCompiler.model.prepare(publication, {
        tables: ["pose"],
        sites: options?.sites ?? allSites(),
      }),
    );
    return poseReader;
  };
  const readSpan = (): IAutoMovieModelReader => {
    if (fullReader && (!options?.tables || options.tables.includes("span")))
      return fullReader;
    spanReader ??= requireArchetypeFixture(
      archetypeFamilyCompiler.model.prepare(publication, {
        tables: ["span"],
        sites: [],
      }),
    );
    return spanReader;
  };
  const affordance = (id: Id) => {
    const found = model.affordances.find((candidate) => candidate.id === id);
    assert.ok(found, id);
    return found;
  };
  const site = (id: Id, state: IAutoMovieModelReader.IState = {}) => {
    const pose = requireArchetypeFixture(readPose().read({ type: "pose", state }));
    const found = pose.affordances.find((candidate) => candidate.id === id);
    assert.ok(found, id);
    return found.frame.translation;
  };
  const line = (id: string, state: IAutoMovieModelReader.IState = {}) =>
    requireArchetypeFixture(readSpan().read({ type: "span", line: id, state })).span;
  return {
    publication,
    model,
    get reader(): IAutoMovieModelReader {
      return readFull();
    },
    affordance,
    site,
    line,
  };
}
