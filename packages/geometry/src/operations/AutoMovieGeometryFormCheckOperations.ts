import { checkFormExpectation as internalCheckFormExpectation } from "../internal/form-check/checkFormExpectation";
import { countAtLeast as internalCountAtLeast } from "../internal/form-check/countAtLeast";

export namespace AutoMovieGeometryFormCheckOperations {
  /**
   * Check a form against the expectation written before measuring it, and run
   * the same shape expectation against the form's box and hull, which it must
   * reject.
   *
   * Every part is realized and placed in the model frame as
   * `measureModelContacts` places it, and the placed parts are merged into one
   * mesh by concatenation. Each given field is then measured: `size` from the
   * merged positions' axis-aligned extents, `pieces` and `genera` from
   * `measureMeshPieces`, `solid` and `empty` from `createMeshWindingQuery`, and
   * `pairs` from `measureModelContacts` with the expectation's `contact`. Each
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
  export const checkFormExpectation = internalCheckFormExpectation;

  /**
   * Refuse a discrete sampling count that is not a safe integer of at least
   * `least`, such as the segment count of a revolved profile.
   *
   * `label` names the count in the thrown message, which reads `<label> must be
   * a safe integer >= <least>`. The check runs before the builder allocates any
   * buffer sized by the count.
   *
   * @param value Count the author supplied.
   * @param least Smallest count the operation can build from.
   * @param label Name of the count in the diagnostic.
   */
  export const countAtLeast = internalCountAtLeast;
}
