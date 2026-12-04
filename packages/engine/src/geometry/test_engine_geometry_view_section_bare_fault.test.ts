import {
  AutoMovieEngineViewSection,
  AutoMovieEngineViewSectionConic,
} from "@automovie/engine";
import type { IAutoMovieViewSection } from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * `AutoMovieEngineViewSectionConic.geometryFault` judges a bare section's source,
 * and `fault` judges a measured section's girth with it.
 *
 * Scenarios:
 *
 * 1. A bare 40 by 30 mm ellipse box at the ellipse shoulder keeps its documented
 *    zero girth and zero diagonals, and `geometryFault` admits it: the source
 *    is convex and inside its supports.
 * 2. The same box prepared fully (`of`) measures a positive finite girth, and
 *    `fault` admits it too.
 * 3. A measured section whose quadrature admitted no finite length (girth
 *    Infinity) or whose girth is zero is refused by `fault`'s arclength
 *    premise, while `geometryFault` admits the same source.
 * 4. A bare section with a shoulder of 1.5, outside (0, 1), keeps its
 *    `geometryFault`, so judging only the source does not admit a broken one.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the bare contract (unmeasured zero measures), the measured girth premise and the source premises that still apply.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares actual bare and full sections and reads both public diagnostics on each, including a measured section with no admitted or a zero girth.
 * @evidence contracts/development/testing.md#independent-expectations An ellipse is convex and touches its supports, so its source has no fault; a positive girth is the perimeter's sign; the zero and Infinity girths are the documented unmeasured and unadmitted values.
 */
export function test_engine_geometry_view_section_bare_fault(): void {
  const box: IAutoMovieViewSection.IBox = { extents: [20, 15, 20, 15] };
  const e: number = AutoMovieEngineViewSection.ELLIPSE;
  const shoulders: [number, number, number, number] = [e, e, e, e];

  // 1.
  const bare: IAutoMovieViewSection.ISection = AutoMovieEngineViewSection.bare(
    box,
    shoulders,
  );
  TestValidator.equals("bare girth is unmeasured", bare.girth, 0);
  TestValidator.equals(
    "bare diagonals are unmeasured",
    bare.diagonals,
    [0, 0, 0, 0],
  );
  TestValidator.equals(
    "a bare ellipse source is admitted",
    AutoMovieEngineViewSectionConic.geometryFault(bare),
    null,
  );

  // 2.
  const full: IAutoMovieViewSection.ISection = AutoMovieEngineViewSection.of(
    box,
    shoulders,
  );
  TestValidator.predicate(
    "a full section measures a positive finite girth",
    full.girth > 0 && full.girth !== Infinity,
  );
  TestValidator.equals(
    "a full ellipse section is admitted",
    AutoMovieEngineViewSectionConic.fault(full),
    null,
  );

  // 3.
  TestValidator.predicate(
    "an unadmitted measured girth is refused",
    AutoMovieEngineViewSectionConic.fault({ ...full, girth: Infinity })?.includes(
      "no admitted finite quadrature",
    ) === true,
  );
  TestValidator.predicate(
    "a zero measured girth is refused",
    AutoMovieEngineViewSectionConic.fault({ ...full, girth: 0 }) !== null,
  );
  TestValidator.equals(
    "the same source's geometry is admitted",
    AutoMovieEngineViewSectionConic.geometryFault(full),
    null,
  );

  // 4.
  TestValidator.predicate(
    "a broken bare source keeps its fault",
    AutoMovieEngineViewSectionConic.geometryFault(
      AutoMovieEngineViewSection.bare(box, [1.5, e, e, e]),
    ) !== null,
  );
}
