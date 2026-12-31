import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration, IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";

import { showsPart } from "./showsPart";

/** Read the drawings and courses in the same choices and group scopes as the published parts. */
export function readDrawingOccurrences(
  declaration: IAutoMovieModelDeclaration,
  model: IAutoMovieModelPublication.IRest,
) {
  const choices = model.provenance.models;
  const enabled = ({ when }: IAutoMovieModelDeclaration.IOccurrence): boolean =>
    AutoMovieGeometryModel.holdsChoice(choices, when, ({ finding }) =>
      assert.fail(finding("model.bind", []).reason));
  const parts = declaration.parts.filter(enabled);
  const drawings = (declaration.drawings ?? []).filter(enabled);
  const repeats = (declaration.repeats ?? []).filter(enabled);
  const mirrors = (declaration.mirrors ?? []).filter(enabled);
  if (declaration.groups?.length)
    AutoMovieGeometryModel.visitModelGroups(
      declaration.groups,
      choices,
      (finding) => assert.fail(finding.reason),
      (body) => {
        if (body.parts) parts.push(...body.parts.filter(enabled));
        if (body.drawings) drawings.push(...body.drawings.filter(enabled));
        if (body.repeats) repeats.push(...body.repeats.filter(enabled));
      },
    );
  const published = new Set(model.parts.map(({ name }) => name));
  const shows = (target: string, name: string | null): boolean =>
    published.has(name) && showsPart({ repeats, mirrors }, target, name, model.dimensions);
  return { parts, drawings, mirrors, shows };
}
