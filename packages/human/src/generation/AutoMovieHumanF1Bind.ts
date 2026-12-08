import type {
  AutoMovieMatrix3Tuple,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
} from "@automovie/interface";

import { HUMAN_F1_BIND_ANKLE } from "../internal/native-body/f1-bind/HUMAN_F1_BIND_ANKLE";
import { HUMAN_F1_BIND_HIP } from "../internal/native-body/f1-bind/HUMAN_F1_BIND_HIP";
import { HUMAN_F1_BIND_NEUTRAL } from "../internal/native-body/f1-bind/HUMAN_F1_BIND_NEUTRAL";
import { HUMAN_F1_BIND_SHOULDER } from "../internal/native-body/f1-bind/HUMAN_F1_BIND_SHOULDER";
import { HUMAN_F1_BIND_THUMB } from "../internal/native-body/f1-bind/HUMAN_F1_BIND_THUMB";
import { humanF1BindApply } from "../internal/native-body/f1-bind/humanF1BindApply";

/**
 * F1's neutral reached from its built skin by weighted binds.
 *
 * The figure is built once, with the joints whose turn to neutral would break a
 * connection on their reference mounts (`AutoMovieHumanF1Placement.NEUTRAL`),
 * and each of those joints then moves the realized skin by every vertex's share
 * of its rigid turn, as a linear-blend skin does. Mature human rigs work this
 * way: MakeHuman, MPFB2 and MetaHuman build at one bind pose and pose by
 * skinning with helpers and correctives; none rebuilds the geometry per pose.
 *
 * A joint's share comes from the figure's own centres. The moving chain and its
 * rivals contest each vertex by capsule distance over each capsule's skin depth
 * at its first segment's middle, and the share is in addition stepped along the
 * moving chain's first segment. Both steps are the quintic
 * (`AutoMovieHumanSkinStep.prepareRamp`), and each joint's two middles and half widths
 * are MPFB2's own: the least-squares fit of this share to the weights of its
 * default rig (`weights.default.json`, CC0) on the HM08 base mesh, the joint's
 * bone and all below it against the rest, read with that mesh's own joint
 * centres and skin depths. The twin, on the far side of the median plane, takes
 * the mirrored turn.
 */
export namespace AutoMovieHumanF1Bind {
  /** One joint's bind. */
  export interface IJoint {
    /** The joint, for receipts. */
    name: string;

    /**
     * The moving chain from the joint, datum names; its first point is the
     * pivot.
     */
    chain: string[];

    /**
     * The rival chains, datum names; a name ending in `'` is read in the twin,
     * mirrored.
     */
    rivals: string[][];

    /** The owners whose skin it may move. */
    owners: RegExp;

    /** The contest's step, skin depths in favour of the moving chain. */
    contest: IStep;

    /**
     * The step along the moving chain's first segment from the joint, in the
     * moving chain's skin depths.
     */
    along: IStep;
  }

  /** One quintic step. */
  export interface IStep {
    /** Where the share is a half. */
    at: number;

    /** Half the width it rises over. */
    half: number;
  }

  /**
   * The thumb's carpometacarpal: the thumb against the palm, each finger and
   * the forearm, over the limb's own skin (the hand, its digits, their
   * blends and the wrist, never the thigh beside it), stepped along the
   * metacarpal past the joint. Fit to MPFB2 within
   * 0.099 over the 104 hand vertices it shares.
   */
  export const THUMB = HUMAN_F1_BIND_THUMB;

  /**
   * The glenohumeral joint: the arm's chain against the trunk's axis and both
   * legs, over every owner but the head's. Fit to MPFB2 within 0.081 over 415
   * vertices.
   */
  export const SHOULDER = HUMAN_F1_BIND_SHOULDER;

  /**
   * The hip: the leg's chain against the trunk's axis, the other leg and both
   * arms, over every owner but the head's. Fit to MPFB2 within 0.086 over 352
   * vertices. Bound before the shoulder, while the arms stand
   * clear of the thighs.
   */
  export const HIP = HUMAN_F1_BIND_HIP;

  /**
   * The ankle: the foot's chain against the shank, over the leg's own skin. Fit
   * to MPFB2 within 0.143 over 222 vertices.
   */
  export const ANKLE = HUMAN_F1_BIND_ANKLE;

  /**
   * The joints the neutral binds, child before parent, the legs before the arms
   * come down beside them. The toes are built on their reference mounts and
   * stay there: the reference stands with the toes on the floor, which is the
   * standing neutral's contact, and binding their straightening sheared the
   * plantar webs between neighbours.
   */
  export const NEUTRAL = HUMAN_F1_BIND_NEUTRAL;

  /**
   * Move a built skin to the target pose's rotations at the bound joints.
   *
   * @param built The assembly the skin was realized from.
   * @param target Each bound joint's rotation on its parent at the target pose.
   * @param mesh The realized skin, metres; the stored side has `z >= 0`.
   * @param joints The joints to bind, child before parent.
   * @returns The moved positions, metres, and per joint the count of vertices
   *   it moved and moved fully.
   * @evidence contracts/development/implementation.md#principled-implementation A capsule contest of the figure's own chains with quintic steps fitted to MPFB2's weights, each joint's rigid turn blended linearly.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One share rule; each joint states only its chains, owners and two steps.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No vertex is moved by hand; a joint moves only its owners' skin, and the twin takes the mirrored turn.
   * @evidence contracts/development/common.md#meaningful-documentation States the share's sources and its estimates.
   * @evidence contracts/development/implementation.md#efficient-algorithms Per joint one pass for the capsule depths and one for the shares.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Both sides read the stored side's capsules.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns call-owned arrays and leaves the mesh untouched.
   */
  export function apply(
    built: IAutoMovieHumanF1.IAssembly,
    target: (name: string) => AutoMovieMatrix3Tuple,
    mesh: Pick<
      IAutoMovieConstructionRealization.IMesh,
      "positions" | "coordinates" | "owners"
    >,
    joints: readonly IJoint[] | undefined = undefined,
  ): {
    positions: Float64Array;
    moved: { name: string; moved: number; full: number; degrees: number }[];
  } {
    return humanF1BindApply(built, target, mesh, joints);
  }
}
