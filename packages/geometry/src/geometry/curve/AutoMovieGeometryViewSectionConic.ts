
import * as implementation from "../../internal/conic/engineViewSectionConic";
import type { IAutoMovieSource } from "../construction/IAutoMovieSource";
import type { IAutoMovieViewSection } from "../loft/IAutoMovieViewSection";

/**
 * Prepares, measures and diagnoses the actual conic/G2 source without replacing
 * it.
 */
export namespace AutoMovieGeometryViewSectionConic {
  /** Prepare shared guides and the retained native quadrature partition. */
  export function prepare(
    box: IAutoMovieViewSection.IBox,
    shoulders: IAutoMovieViewSection.ISection["shoulders"],
  ): IAutoMovieSource {
    return implementation.prepare(box, shoulders);
  }

  /**
   * Actual native-piece arclength after a fixed diagonal map, in the same
   * length unit.
   *
   * AxisScale is dimensionless, finite and nonzero; reflection has the same
   * norm. Source extents, controls, weights, native supports and partitions
   * remain unchanged. Only derivative/control differences enter the mapped
   * norm. tolerance is a positive native estimated target, default 1e-7.
   *
   * @returns The length, or null for a failed source, a zero axis scale, a
   *   nonpositive tolerance or extent, or a quadrature that exhausts its work
   *   or depth before admitting a positive length.
   */
  export function length(
    section: Pick<IAutoMovieViewSection.ISection, "conics">,
    axisScale: readonly [number, number] | undefined = undefined,
    tolerance?: number,
  ): number | null {
    return implementation.length(section, axisScale, tolerance);
  }

  /**
   * Actual geometry and measured-girth diagnostic, otherwise null. A measured
   * section is refused when its quadrature admitted no finite girth or its
   * girth is not positive. Judge a bare section, whose girth is unmeasured,
   * with {@link geometryFault}.
   */
  export function fault(
    section: Pick<IAutoMovieViewSection.ISection, "conics" | "box" | "girth">,
  ): string | null {
    return implementation.fault(section);
  }

  /** Actual geometry diagnostic for source-only or measured sections. */
  export function geometryFault(
    section: Pick<IAutoMovieViewSection.ISection, "conics" | "box">,
  ): string | null {
    return implementation.geometryFault(section);
  }
}
