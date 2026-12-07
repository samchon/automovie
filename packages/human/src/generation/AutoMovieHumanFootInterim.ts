import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootInterim,
  IAutoMovieHumanFootPart,
  IAutoMovieHumanLegWalk,
  IAutoMovieHumanToePart,
} from "@automovie/interface";

import { humanFootInterimDefine } from "../internal/foot/foot-interim/humanFootInterimDefine";
import { humanFootInterimOf } from "../internal/foot/foot-interim/humanFootInterimOf";
import { humanFootInterimPrepare } from "../internal/foot/foot-interim/humanFootInterimPrepare";
import { humanFootInterimToes } from "../internal/foot/foot-interim/humanFootInterimToes";

/**
 * A foot and its toes from the person's foot dimensions and the reference set's
 * foot outline (`AutoMovieHumanReferenceOutlines.FOOT`: lateral and medial
 * edges about the heel-to-toe axis and the dorsum's and sole's heights, per
 * foot length; `AutoMovieHumanFootPlaces`: the foot's yaw, the ankle's place
 * along it, the toes' along maxima and across loop means; estimated from the private reference set, no
 * published source gives a foot's outline).
 *
 * The foot's axis turns out by its yaw from the heel, which stands behind the
 * ankle centre by the ankle's place. Its sites are the heel half-way to the
 * ankle's place, the ankle's place, the instep and the ball (`instepLength`,
 * `ballOfFootLength`), plus all distinct outline-table rows. The
 * axis stands at half the lowest dorsum among the sites, and each site's box
 * is the table's edges about the axis there. The forefoot closes half-way
 * from the ball to the shortest toe's tip, where the toes have taken over.
 *
 * Each toe runs from its retained cascade/root-u proxy to a generated distal apex. That apex
 * combines its retained foremost along reach with its first accepted loop's
 * vertex-mean across position: these are different observations, not a
 * measured three-dimensional tip or MTP/PIP/DIP landmarks.
 * Its breadth is a packing proxy: the mean gap to its neighbours' across means,
 * or the one gap at either end, since the toes fill the
 * forefoot side by side. The actual leg's sagittal cut replaces the retained
 * ankle-cut envelope in the dorsal source. Each toe root and hidden start
 * read the final parent's complete native field at their own across place.
 * The resulting local vertical chord owns proximal centre and depth, with
 * its available physical derivatives and original frame retained explicitly.
 * Distal depth belongs to the individual toe: the retained FootPrior D/B
 * ratio times its across-gap breadth in the original per-L pattern, before
 * the common transverse scale. That ratio's extraction site is unverified,
 * and its transfer to this foot-axis chart is a modelling proxy. The FOOT
 * dorsum envelope includes all toes and cannot supply an individual depth.
 * The moving origin height and signed plantar edge share one angle clock,
 * knot partition and jets; their sum is the authored nonnegative absolute
 * plantar curve. This local transfer does not assert identical parent and
 * child contact arcs or world C2. The midpoint and hidden inner start are generating stations,
 * not measured phalangeal joint centres; the latter remains owed.
 */
export namespace AutoMovieHumanFootInterim {
  /**
   * Define the foot and its toe attachments in one shared source frame.
   * Head-u is transferred from its retained global forefoot support fraction,
   * not interpreted as a fraction of each root's local cut. This is a
   * normalized placement convention, not recovery of an old rigid frame.
   * One positive transverse scale closes the entire host-plus-toe source
   * region, because the retained FOOT envelope already includes toe loops.
   * The leg's independent tape and sagittal contacts are never scaled by it.
   * Local chord heights may change when the native across field changes;
   * only the original horizontal guides are an across-homogeneous family.
   * Root-u first transfers into the retained host supports; after the common
   * scale it is not a newly measured fraction of the group's final extrema.
   *
   * @throws {Error} If a required source, affine/chart premise or positive group breadth is unavailable. This is a construction failure, not proof that a supplied anatomical measurement is invalid; no normalized definition or substituted shape is returned.
   *
   * @evidence contracts/common.md#principled-implementation Builds the actual foot input once, then derives each skin root and distal proxy in that input's heel/axis/support datum.
   * @evidence contracts/common.md#clear-and-simple-design A single result supplies the production foot and five digit builders with the same source objects.
   * @evidence contracts/common.md#prohibited-implementation-shortcuts Adds no measured joint claim, person correction, old-frame registration, skin readback or root clamp.
   * @evidence contracts/common.md#meaningful-documentation States retained global head-u transfer and separates source skin points from skeletal landmarks and final support acceptance.
   * @evidence contracts/performance.md#efficient-algorithms Prepares a fixed-size unit-across source family, reads its shared continuous-source critical candidates once, then constructs that family's final scale without running a loft.
   * @evidence contracts/performance.md#reuse-equivalent-work Shares one frame, station plan and retained host-support preparation between the unit and final source definitions; all toes then share the final host record.
   * @evidence contracts/performance.md#bound-retention-and-release-resources Returns call-owned records without a cache, sampler or realized skin reference.
   */
  export function prepare(
    name: "left" | "right",
    d: IAutoMovieHumanFootFrame.IDimensions,
    ankle: AutoMovieVector3Tuple,
    leg: IAutoMovieHumanFootInterim.IAnkleInput,
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
  ): IAutoMovieHumanFootInterim.IPrepared {
    return humanFootInterimPrepare(name, d, ankle, leg, measures, scale);
  }

  /** Explicit original-parent publication preserves the previous public definition contract. */
  export function define(
    ...args: IAutoMovieHumanFootInterim.DefineArgs
  ): IAutoMovieHumanFootInterim.IDefinition {
    return humanFootInterimDefine(...args);
  }

  /**
   * The foot part's input.
   *
   * @param name The side.
   * @param d The foot's dimensions, calibration mm.
   * @param ankle The ankle centre.
   * @param measures The person's measures, world mm.
   * @param scale Calibration millimetres per world millimetre.
   * @returns The foot part's input.
   */
  export function of(
    name: "left" | "right",
    d: IAutoMovieHumanFootFrame.IDimensions,
    ankle: AutoMovieVector3Tuple,
    leg: IAutoMovieHumanLegWalk.IDefinition,
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
  ): IAutoMovieHumanFootPart.IInput {
    return humanFootInterimOf(name, d, ankle, leg, measures, scale);
  }

  /**
   * The toes' walks, the hallux first.
   *
   * @param name The side.
   * @param d The foot's dimensions, calibration mm.
   * @param ankle The ankle centre.
   * @param measures The person's measures, world mm.
   * @param scale Calibration millimetres per world millimetre.
   * @returns Each toe's walk.
   */
  export function toes(
    name: "left" | "right",
    d: IAutoMovieHumanFootFrame.IDimensions,
    ankle: AutoMovieVector3Tuple,
    leg: IAutoMovieHumanLegWalk.IDefinition,
    measures: IAutoMovieHumanBodyMeasures,
    scale: number,
  ): IAutoMovieHumanToePart.IInput[] {
    return humanFootInterimToes(name, d, ankle, leg, measures, scale);
  }
}
