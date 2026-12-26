import type { IAutoMovieViewSection } from "../../../geometry/loft/IAutoMovieViewSection";
import { geometryFault } from "./geometryFault";

/**
 * Read a section's geometry or measured-girth fault, or `null`.
 *
 * A measured section is refused when its quadrature admits no finite, positive
 * girth. Judge a bare section with `geometryFault`.
 */
export function fault(
  section: Pick<IAutoMovieViewSection.ISection, "conics" | "box" | "girth">,
): string | null {
  if (section.conics.failure !== null) return section.conics.failure;

  // A measured girth is a positive length, and Infinity where the quadrature
  // admitted no finite one.
  if (!Number.isFinite(section.girth) || !(section.girth > 0))
    return "the actual native arclength has no admitted finite quadrature";
  return geometryFault(section);
}
