import { AutoMovieGeometryMeshBuildingOperations } from "@automovie/geometry";
import type {
  IAutoMovieFormCheck,
  IAutoMovieFormExpectation,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { MUTANTS } from "./MUTANTS";
import { SHAPE_FIELDS } from "./SHAPE_FIELDS";
import { boxOf } from "./boxOf";
import { checkFormExpectationShape } from "./checkFormExpectationShape";
import { merged } from "./merged";
import { pairs } from "./pairs";
import { pointsOf } from "./pointsOf";

export function checkFormExpectation(
  model: IAutoMovieModel,
  expectation: IAutoMovieFormExpectation,
): IAutoMovieFormCheck {
  if (expectation.pairs !== undefined && expectation.contact === undefined)
    throw new Error("A form expectation with pairs needs a contact distance.");
  const ids: Set<string> = new Set(
    model.parts.map((part: IAutoMovieModelPart): string => part.id),
  );
  for (const pair of expectation.pairs ?? []) {
    for (const id of [pair.part, pair.other])
      if (!ids.has(id))
        throw new Error(`A form expectation pair names no part "${id}".`);
    if (pair.part === pair.other)
      throw new Error(`A form expectation pair names "${pair.part}" twice.`);
  }

  const form: IAutoMovieMesh = merged(model);
  const findings: IAutoMovieFormCheck.IFinding[] = checkFormExpectationShape(
    "form",
    form,
    expectation,
  );
  if (expectation.pairs !== undefined)
    findings.push(...pairs(model, expectation.pairs, expectation.contact!));

  const loose: IAutoMovieFormExpectation.Mutant[] = [];
  const shaped: boolean = SHAPE_FIELDS.some(
    (field: keyof IAutoMovieFormExpectation): boolean =>
      expectation[field] !== undefined,
  );
  const points: IAutoMovieVector3[] = shaped ? pointsOf(form) : [];
  for (const mutant of MUTANTS) {
    const own: IAutoMovieFormCheck.IFinding[] = shaped
      ? checkFormExpectationShape(
          mutant,
          mutant === "box" ? boxOf(points) : AutoMovieGeometryMeshBuildingOperations.buildConvexHull(points),
          expectation,
        )
      : [];
    findings.push(...own);
    if (own.length === 0 && !(expectation.matches ?? []).includes(mutant))
      loose.push(mutant);
  }
  return { findings, loose };
}
