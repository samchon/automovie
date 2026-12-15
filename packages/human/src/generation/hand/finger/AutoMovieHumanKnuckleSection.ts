import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanKnuckleSection,
} from "@automovie/interface";

import { humanKnuckleSectionMeasure } from "../../../internal/hand/knuckle-section/humanKnuckleSectionMeasure";

/**
 * The hand's section through knuckles II and V on a meshed skin, as ANSUR II
 * and ISO 7250-1 measure hand breadth and hand circumference: the plane
 * through the knuckles' midpoint that holds the line from II to V and stands
 * square to the hand's axis from the wrist centre to knuckle III. The breadth
 * is the section's extent along that line, the circumference the perimeter of
 * its convex hull (a taut tape bridges every hollow).
 *
 * The hand's solve reads its chains cheaply; this reads the skin the surface
 * actually builds, the palm's rings and, at the borders, the webs' columns
 * that carry the border out to the index and little fingers' roots, so the
 * solve can be steered to what the skin measures.
 */
export namespace AutoMovieHumanKnuckleSection {
  /**
   * Measure a mesh's knuckle section.
   *
   * @param positions Flat vertex positions, mm.
   * @param indices Flat triangle indices.
   * @param mcps Knuckles II, III and V.
   * @param centre The wrist centre.
   */
  export function measure(
    positions: ArrayLike<number>,
    indices: ArrayLike<number>,
    mcps: IAutoMovieHumanKnuckleSection.MeasureMcps,
    centre: AutoMovieVector3Tuple,
  ): IAutoMovieHumanKnuckleSection.IMeasure {
    return humanKnuckleSectionMeasure(positions, indices, mcps, centre);
  }
}
