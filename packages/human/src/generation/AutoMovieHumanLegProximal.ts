import type {
  IAutoMovieHumanLegProximal,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanLegProximalCreate } from "../internal/leg/leg-proximal/humanLegProximalCreate";

/**
 * An unmeasured proximal leg outline constrained by its actual parent field.
 *
 * @evidence contracts/common.md#principled-implementation The canonical parent section intersects the actual femur's lateral ray plane; implicit native total2 differentiates that same parent exit along the unchanged child path.
 * @evidence contracts/common.md#clear-and-simple-design Returns one original outline and its complete parent/contact record; the caller retains all other source functions and performs its existing loft once.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No public-width clamp, independent ellipse, moved bone, changed tape or mesh readback supplies the contact. Missing physical jets remain failures.
 * @evidence contracts/common.md#meaningful-documentation Distinguishes a declared lateral source transfer from equality of the entire child ring or final world C2, and requires the actual trial/final parent identity at the caller.
 * @evidence contracts/performance.md#efficient-algorithms One bounded Illinois section root and a fixed two-by-two implicit solve precede an O(n) original-knot pass.
 * @evidence contracts/performance.md#reuse-equivalent-work Reuses the existing native source wrapper and public parameter/outline owners; no section meshing, raw loft or independent root algorithm is introduced.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The definition owns its finite outline and borrowed parent/contact records; no global cache or process is retained.
 */
export namespace AutoMovieHumanLegProximal {
  /**
   * Constrain only the unmeasured pole-to-thigh outward source. The canonical
   * parent is level in its actual declared X/Z chart; the child reference and
   * contact must lie on the same unchanged straight femur run. The contact
   * matches a local parent exit, not the parent's global half breadth.
   *
   * @evidence contracts/common.md#principled-implementation Uses the parent's full native phase and physical total2, the actual child frame and exact original pole parameter; copies all original scalar values/two parameter jets from the public thigh onward.
   * @evidence contracts/common.md#clear-and-simple-design One source-authoring result precedes the existing common definition/loft path.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Refuses unsupported charts, missing jets, invalid contact order or nonzero ray/plane residuals instead of moving inputs or shrinking measured sections.
   * @evidence contracts/common.md#meaningful-documentation Reports the limited lateral transfer and preserves the caller's responsibility to consume the same final parent after coupled tape solving.
   * @evidence contracts/performance.md#efficient-algorithms At most one hundred fixed-size root evaluations and O(n) knot reads; no raw geometry is built.
   * @evidence contracts/performance.md#reuse-equivalent-work The prepared native field serves the root, final point and both implicit derivatives; the old outline supplies all retained spans.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Only the authored outline and its finite ownership record escape synchronous preparation.
   */
  export function create(
    child: IAutoMovieViewPart,
    thigh: number,
    parent: IAutoMovieHumanLegProximal.IParent,
    outward: 1 | -1,
  ): IAutoMovieHumanLegProximal.IResult {
    return humanLegProximalCreate(child, thigh, parent, outward);
  }
}
