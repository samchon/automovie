import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedLimbOriented } from "./IQuadrupedLimbOriented";
import type { IQuadrupedLimbRange } from "./IQuadrupedLimbRange";

/** A chain prepared from five neutral model-space controls. */
export interface IQuadrupedLimbPrepared {
  /**
   * Read the distance band at a relative carpus/hock fold, degrees.
   *
   * @param fold Relative fold from the neutral carriage; fore rotates
   *   negatively, hind positively.
   * @returns Fresh minimum/maximum root-to-terminal distances in metres.
   * @throws {RangeError} For a collapsed lower carriage or an unrepresentable
   *   distance band.
   */
  range: (fold: number) => IQuadrupedLimbRange;

  /**
   * Solve five model-space controls with supplied root and goal unchanged.
   *
   * @param root Current attachment in the source sagittal plane, metres.
   * @param goal Exact terminal endpoint in that plane, metres.
   * @param fold Relative carpus/hock fold in degrees, with range's fore/hind
   *   convention.
   * @returns Five fresh points; the first and last copy root and goal
   *   exactly.
   * @throws {RangeError} For nonplanarity beyond construction roundoff, zero
   *   distance, unreachable geometry or unrepresentable positive bars.
   */
  solve: (
    root: IAutoMovieVector3,
    goal: IAutoMovieVector3,
    fold: number,
  ) => IAutoMovieVector3[];

  /**
   * Bind an explicit terminal-bar direction, normalized once in model space.
   *
   * @param direction Nonzero direction of the last bar, ankle to terminal.
   * @param supportPlane When true, the planted endpoint may determine a
   *   tilted limb plane while the proximal attachment stays fixed.
   * @returns A reader whose target/band constrain the proximal three bars.
   * @throws {RangeError} For a zero or unrepresentable axis, or a lateral
   *   axis under the default sagittal contract.
   */
  oriented: (
    direction: IAutoMovieVector3,
    supportPlane?: boolean,
  ) => IQuadrupedLimbOriented;
}
