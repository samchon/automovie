import type { IAutoMovieViewSection } from "@automovie/interface";

import { geometryFault } from "./geometryFault";

export function fault(
  section: Pick<IAutoMovieViewSection.ISection, "conics" | "box" | "girth">,
): string | null {
  if (section.conics.failure !== null) return section.conics.failure;

  // A measured girth is a positive length, and Infinity where the quadrature
  // admitted no finite one.
  if (section.girth === Infinity || section.girth <= 0)
    return "the actual native arclength has no admitted finite quadrature";
  return geometryFault(section);
}
