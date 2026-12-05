import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootConnection,
  IAutoMovieHumanFootSource,
} from "@automovie/interface";

import { humanFootConnectionAnkle } from "../internal/foot/foot-connection/humanFootConnectionAnkle";
import { humanFootConnectionChord } from "../internal/foot/foot-connection/humanFootConnectionChord";

/**
 * Local contacts evaluated on the same generating source, through either its
 * complete capability or its explicitly retained regional authority. A regional
 * contact does not claim that the proximal parent has already completed.
 *
 * @evidence contracts/common.md#principled-implementation Native polar positions and total2 derivatives define a sagittal ankle cut or implicit fixed-across vertical chord on the actual parent.
 * @evidence contracts/common.md#clear-and-simple-design Retains the generating owner, original frame and qualified derivatives beside each transfer; a regional capability leaves full-parent completion explicit.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No global roof, box containment, independent ellipse, mesh readback or fictitious derivative replaces local contact.
 * @evidence contracts/common.md#meaningful-documentation Gives calibration-mm/radian coordinates, residual boundary and absence semantics; these contacts do not certify a full child arc or world C2.
 * @evidence contracts/performance.md#efficient-algorithms Two bounded Illinois roots per toe contact and two direct phase readings per ankle cut avoid section or loft construction.
 * @evidence contracts/performance.md#reuse-equivalent-work Every contact retains its one prepared parent and station closures are reused across the root evaluations.
 * @evidence contracts/performance.md#bound-retention-and-release-resources The definition owns finite records and closures with no global cache or external handle.
 */
export namespace AutoMovieHumanFootConnection {
  /**
   * Cut a fixed vertical parent chart at the real across location; implicit
   * differentiation retains its full native shape.
   *
   * @evidence contracts/common.md#principled-implementation Solves both monotone polar half branches and differentiates v(s,phi(s))=across+slope*s twice with the native total2 chain rule.
   * @evidence contracts/common.md#clear-and-simple-design One record exposes both world heights, midpoint, depth and separately available jets.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Requires residual at most1e-9 mm and available nondegenerate phase/frame derivatives; no clamp or ellipse approximation repairs failure.
   * @evidence contracts/common.md#meaningful-documentation States the fixed vertical chart premise, across path slope and absent physical2 behavior.
   * @evidence contracts/performance.md#efficient-algorithms Two roots have at most100 iterations each; each native phase evaluation is fixed-size.
   * @evidence contracts/performance.md#reuse-equivalent-work One station preparation supplies both roots and their analytic derivatives.
   * @evidence contracts/performance.md#bound-retention-and-release-resources The returned chord retains only its generating owner and fixed-size contact data; regional demand does not retain a newly completed proximal parent.
   */
  export function chord(
    owner: IAutoMovieHumanFootSource.ISource,
    station: number,
    across: number,
    slope: number | undefined = undefined,
  ): IAutoMovieHumanFootConnection.IChord {
    return humanFootConnectionChord(owner, station, across, slope);
  }

  /**
   * Intersect the actual ankle section with the foot sagittal plane through its
   * original centre.
   *
   * @evidence contracts/common.md#principled-implementation The original polar direction solves the plane equation dot(u,a)*cos(phi)+dot(v,a)*sin(phi)=0, and the native field supplies both complete-section points.
   * @evidence contracts/common.md#clear-and-simple-design Retains the same generating owner, station, frame, available frame jets and phases; a regional owner does not assert completed proximal geometry.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Does not transfer independent ankle width, a global roof or a box reconstructed from four numbers.
   * @evidence contracts/common.md#meaningful-documentation Identifies this as a sagittal transfer, not identity of all foot and ankle boundary phases.
   * @evidence contracts/performance.md#efficient-algorithms One station preparation and two native readings use fixed work.
   * @evidence contracts/performance.md#reuse-equivalent-work Both points use the identical station field and original frame.
   * @evidence contracts/performance.md#bound-retention-and-release-resources A definition owns the fixed-size result and its borrowed generating capability; no full-parent solve is triggered by a regional contact.
   */
  export function ankle(
    owner: IAutoMovieHumanFootSource.ISource,
    station: number,
    along: AutoMovieVector3Tuple,
  ): IAutoMovieHumanFootConnection.IAnkle {
    return humanFootConnectionAnkle(owner, station, along);
  }
}
