import type {
  IAutoMovieFormCheck,
  IAutoMovieFormExpectation,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { buildConvexHull } from "../mesh-building/buildConvexHull";
import type { IFormPart } from "./IFormPart";
import { MUTANTS } from "./MUTANTS";
import { SHAPE_FIELDS } from "./SHAPE_FIELDS";
import { boxOf } from "./boxOf";
import { checkFormExpectationShape } from "./checkFormExpectationShape";
import { merged } from "./merged";
import { pairs } from "./pairs";
import { placeForm } from "./placeForm";
import { pointsOf } from "./pointsOf";

/**
 * Check a form against the expectation written before measuring it, and run
 * the same shape expectation against the form's box and hull, which it must
 * reject.
 *
 * Every part is realized and placed in the model frame as
 * `measureModelContacts` places it. Shape fields share one concatenated
 * mesh. Each given field is then measured: `size` from the
 * merged positions' axis-aligned extents, `pieces` and `genera` from
 * `measureMeshPieces`, `solid` and `empty` from `createMeshWindingQuery`, and
 * `pairs` by the same pair measurement as `measureModelContacts`. Each
 * failure becomes one finding naming its field, its subject and the measured
 * value against the expected one.
 *
 * The shape fields, every field but `pairs` and `contact`, also run on two
 * one-part mutants built from every placed vertex: the 12-triangle
 * axis-aligned box and the convex hull from `buildConvexHull`. Their failures
 * are findings with subject `box` or `hull`. A mutant that fails no given
 * shape field and is not listed in `matches` is `loose`: the expectation
 * cannot tell it from the form, so it says too little. An expectation with no
 * shape field therefore reports both mutants loose, and the mutants are not
 * built. The form passes when no finding names the form and `loose` is
 * empty.
 *
 * The model is only read. Throws when `pairs` is given without `contact`,
 * when a pair names a part the model lacks or one part twice, when a shape
 * field needs the hull of placed vertices that span no volume, and passes on
 * the refusals of the realization, placement, winding query and contact
 * report.
 *
 * @param model A built model, whatever composed it.
 * @param expectation What the form must be.
 * @returns The findings and the loose mutants.
 */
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

  const parts: IFormPart[] = placeForm(model);
  const loose: IAutoMovieFormExpectation.Mutant[] = [];
  const shaped: boolean = SHAPE_FIELDS.some(
    (field: keyof IAutoMovieFormExpectation): boolean =>
      expectation[field] !== undefined,
  );
  const form: IAutoMovieMesh | null = shaped ? merged(parts) : null;
  const findings: IAutoMovieFormCheck.IFinding[] = form
    ? checkFormExpectationShape("form", form, expectation)
    : [];
  if (expectation.pairs !== undefined)
    findings.push(...pairs(parts, expectation.pairs, expectation.contact!));
  const points: IAutoMovieVector3[] = form ? pointsOf(form) : [];
  for (const mutant of MUTANTS) {
    const own: IAutoMovieFormCheck.IFinding[] = shaped
      ? checkFormExpectationShape(
          mutant,
          mutant === "box" ? boxOf(points) : buildConvexHull(points),
          expectation,
        )
      : [];
    findings.push(...own);
    if (own.length === 0 && !(expectation.matches ?? []).includes(mutant))
      loose.push(mutant);
  }
  return { findings, loose };
}
