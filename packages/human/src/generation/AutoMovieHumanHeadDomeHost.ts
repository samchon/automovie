import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadDome,
  IAutoMovieHumanHeadDomeHost,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { humanHeadDomeHostAttachment } from "../internal/head/head-dome-host/humanHeadDomeHostAttachment";
import { humanHeadDomeHostContact } from "../internal/head/head-dome-host/humanHeadDomeHostContact";
import { humanHeadDomeHostRadius } from "../internal/head/head-dome-host/humanHeadDomeHostRadius";

/**
 * Original material plane, regular contact and transverse curvature for
 * regional caps.
 *
 * @evidence contracts/common.md#principled-implementation One original native field supplies actual plane inversion, bracketed contact and local curvature independently of anatomical placement anchors.
 * @evidence contracts/common.md#clear-and-simple-design The cap author retains one material datum while this owner handles its original-source queries.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Uses no realized mesh, domain extension, seed relocation or invented derivative; local contact does not certify the whole footprint.
 * @evidence contracts/common.md#meaningful-documentation Queries use calibration mm and preserve the distinction between plane incidence, regular contact and point poles.
 * @evidence contracts/performance.md#efficient-algorithms Original scalar admission and source-site ordering precede bounded native/axis queries at their owners' costs; the individual factories state their query budgets.
 * @evidence contracts/performance.md#reuse-equivalent-work Each contact search shares its one source admission and reuses a fixed-plane native preparation when available.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Only caller-owned original sources and contact frames survive; no global registry or cache is retained.
 */
export namespace AutoMovieHumanHeadDomeHost {
  /**
   * Original transverse curvature in the supplied query point's radial
   * direction.
   *
   * @param host Actual parent source, original station, plane and supplied
   *   query point.
   * @returns Native transverse radius in calibration mm.
   * @evidence contracts/common.md#principled-implementation Prepares the actual parent's four signed original supports, effective fullness and cap laws, then reads native phase derivatives in its actual section frame.
   * @evidence contracts/common.md#clear-and-simple-design The complete parent datum owns station and frame; no child-base coordinate selects them.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts No output mesh, size proxy, reflected positive quarter or fabricated derivative supplies this radius; a broken native source throws.
   * @evidence contracts/common.md#meaningful-documentation A local transverse radius is not a whole-footprint containment or principal-curvature certificate.
   * @evidence contracts/performance.md#efficient-algorithms Fixed-count extent/fullness queries retain each already-prepared scalar owner's knot-search cost, followed by fixed-size native-quarter preparation and one phase/curvature reading; no scalar admission occurs here.
   * @evidence contracts/performance.md#reuse-equivalent-work One prepared complete source supplies the selected native section and its phase derivatives.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Native query geometry and local vectors are transient; only the radius escapes while the source/frame remain borrowed from IHost.
   */
  export function radius(host: IAutoMovieHumanHeadDomeHost.IHost): number {
    return humanHeadDomeHostRadius(host);
  }

  /**
   * Locate a supplied placement point in the original source's parallel planes.
   *
   * @param parent Identical original parent source.
   * @param point World placement point, calibration mm, which may lie off the
   *   parent surface.
   * @returns Complete parent-plane datum in its own physical source station
   *   clock.
   * @evidence contracts/common.md#principled-implementation Inverts the original axis plane equation over its declared source domain, then retains that exact frame and original scalar preparation.
   * @evidence contracts/common.md#clear-and-simple-design Explicit parallel-plane admission and one bracketed source-plane inverse precede native curvature reading.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts No world-Y/station equivalence, child relocation, domain clamp, mesh footpoint or proxy fallback is assumed.
   * @evidence contracts/common.md#meaningful-documentation Parallel planes must bracket the supplied point; the result establishes its plane but not surface incidence. A missing plane is an explicit premise failure.
   * @evidence contracts/performance.md#efficient-algorithms Original scalar admission takes linear time/retained storage in parent knots. Constant endpoint reads and at most fifty-six inverse iterations retain the axis owner's at-query cost; each iteration uses fixed temporary storage.
   * @evidence contracts/performance.md#reuse-equivalent-work The shared plane inverse receives the identical admitted source; it performs no second admission.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Only the returned caller-owned parent datum survives; no global cache or emitted surface is retained.
   */
  export function attachment(
    parent: IAutoMovieViewPart,
    point: AutoMovieVector3Tuple,
  ): IAutoMovieHumanHeadDomeHost.IHost {
    return humanHeadDomeHostAttachment(parent, point);
  }

  /**
   * First bracketed regular contact of the unchanged nominal cap axis and its
   * original material parent.
   *
   * @evidence contracts/common.md#principled-implementation Searches the declared axis segment on original knot-plane intervals, using the complete signed native field and actual parallel planes. Exact endpoints remain authoritative; a missing bracket, point pole or unresolved 1e-8 mm radial residual is rejected rather than moved.
   * @evidence contracts/common.md#clear-and-simple-design One original admission and one contact owner serve every regional cap; placement anchors remain independent metadata.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts No output mesh, domain extension, seed clamp, alternate parent or missing derivative supplies contact. Bracket detection does not certify unbracketed tangencies or the complete footprint.
   * @evidence contracts/common.md#meaningful-documentation The parameter is physical mm from the original nominal base toward its original apex; the first regular bracket is the explicit selection convention.
   * @evidence contracts/performance.md#efficient-algorithms Linear scalar admission, O(n) actual-axis site queries and O(n log n) source-site sorting precede endpoint/final readings and at most forty-eight bisections per bracket. A plane inverse retains up to fifty-six actual-axis queries and scalar lookup costs; fixed-plane readers reuse their located station.
   * @evidence contracts/performance.md#reuse-equivalent-work One admitted source serves the entire search and returned datum; fixed-plane frame and native phase preparation are shared by every residual query.
   * @evidence contracts/performance.md#bound-retention-and-release-resources O(n) sites and local search readings are call-owned; only the selected original source/frame/contact survive in IHost.
   */
  export function contact(
    parent: IAutoMovieViewPart,
    dome: Omit<IAutoMovieHumanHeadDome.IDome, "host">,
  ): IAutoMovieHumanHeadDomeHost.IHost {
    return humanHeadDomeHostContact(parent, dome);
  }
}
