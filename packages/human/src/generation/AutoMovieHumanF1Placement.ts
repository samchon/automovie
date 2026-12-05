import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicPose,
  IAutoMovieHumanF1Placement,
  IAutoMovieHumanSegmentFrame,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { HUMAN_F1_PLACEMENT_ARTICULATED } from "../internal/native-body/f1-placement/HUMAN_F1_PLACEMENT_ARTICULATED";
import { HUMAN_F1_PLACEMENT_BOUND } from "../internal/native-body/f1-placement/HUMAN_F1_PLACEMENT_BOUND";
import { HUMAN_F1_PLACEMENT_NEUTRAL } from "../internal/native-body/f1-placement/HUMAN_F1_PLACEMENT_NEUTRAL";
import { HUMAN_F1_PLACEMENT_REFERENCE } from "../internal/native-body/f1-placement/HUMAN_F1_PLACEMENT_REFERENCE";
import { HUMAN_F1_PLACEMENT_RIGID } from "../internal/native-body/f1-placement/HUMAN_F1_PLACEMENT_RIGID";
import { humanF1PlacementDirection } from "../internal/native-body/f1-placement/humanF1PlacementDirection";
import { humanF1PlacementFrame } from "../internal/native-body/f1-placement/humanF1PlacementFrame";
import { humanF1PlacementFrames } from "../internal/native-body/f1-placement/humanF1PlacementFrames";
import { humanF1PlacementPath } from "../internal/native-body/f1-placement/humanF1PlacementPath";
import { humanF1PlacementPlace } from "../internal/native-body/f1-placement/humanF1PlacementPlace";
import { humanF1PlacementPoint } from "../internal/native-body/f1-placement/humanF1PlacementPoint";
import { humanF1PlacementPoints } from "../internal/native-body/f1-placement/humanF1PlacementPoints";
import { humanF1PlacementRepose } from "../internal/native-body/f1-placement/humanF1PlacementRepose";
import { humanF1PlacementRuns } from "../internal/native-body/f1-placement/humanF1PlacementRuns";

/**
 * f1's placing read at a pose: the stored local tables (`AutoMovieHumanF1Placing`) mapped through the chain of segment frames into the
 * figure's frame.
 *
 * A pose is one rotation per joint (`AutoMovieHumanSegmentFrame.world`); a joint the pose leaves undefined keeps its reference rotation,
 * so no pose at all is the reference pose, the pose f1 was traced in. A point of the table is `o + A q` in its segment's posed frame and a
 * direction `A q`, so a rotation of a joint moves every datum of the segments past it rigidly and leaves every stored value as it was.
 *
 * A family is placed by three kinds of field and no other: its path's `centres`, each a datum of the segment it stands in; its `up`, a
 * direction of its path's first segment; and each relief's `axis` and `turn`, directions of the segment its window lies on. Its section
 * table is local to that path already (`AutoMovieHumanConicLoft.axis`), so `place` carries it untouched. Where a pose changes a path's
 * joint angles, the family is carried by `AutoMovieHumanConicPose`: its turns keep their set-backs, its stations are mapped and its chart
 * takes the roll its joints' twists ask for, each an exact no-op at the reference pose.
 */
export namespace AutoMovieHumanF1Placement {
  /** The frames of the reference pose: the chain at its own rotations. */
  export const REFERENCE = HUMAN_F1_PLACEMENT_REFERENCE;

  /**
   * The rigid parts of the tree: the ear and the nose stand on the head and the breast on the thorax. They are not joints: a rigid
   * part's rotation says how the part stands on its parent and is a constant of the body, at every pose.
   */
  export const RIGID = HUMAN_F1_PLACEMENT_RIGID;

  /**
   * The articulated joints, each by the segment it moves: the shoulder (`humerus`), the elbow (`forearm`), the wrist (`hand`), every
   * finger's and the thumb's three joints, the hip (`femur`), the knee (`tibia`), the ankle (`foot`) and every toe's two. The pelvis is
   * the root, and the thorax and the head stand on it without a joint for now (the trunk is one family on one straight path).
   */
  export const ARTICULATED = HUMAN_F1_PLACEMENT_ARTICULATED;

  /**
   * The pose the neutral skin is built at: every articulated joint (`ARTICULATED`) at the identity, its segment's axes parallel to its
   * parent's, the Neutral-0 of every hinge, except the joints in `BOUND`, which keep their reference mounts. The root, the trunk's frames
   * and the rigid parts (`RIGID`) keep their reference rotations, since none of them is a joint's angle. The neutral itself is this skin
   * moved by `AutoMovieHumanF1Bind` to `AutoMovieHumanF1.neutralTarget`'s rotations.
   */
  export function NEUTRAL(name: string): AutoMovieMatrix3Tuple | undefined {
    return HUMAN_F1_PLACEMENT_NEUTRAL(name);
  }

  /**
   * The joints the skin is built on their reference mounts and turned to neutral by its bind (`AutoMovieHumanF1Bind`): the shoulder,
   * whose hanging turn would take the armscye's cut out of its admissible contact; the thumb's carpometacarpal, whose identity would
   * lay the thumb through the palm; the hip, whose rebuilt thigh stands proud of the trunk's band in a ring; the ankle; and the toes,
   * whose rebuilt phalanges part into separate swollen rolls and which keep the standing reference's floor contact. The hinges between (elbow, wrist, fingers, knee) are built at
   * neutral, where their rebuilt form matches the reference's.
   */
  export const BOUND = HUMAN_F1_PLACEMENT_BOUND;

  /**
   * The invocation's segment chain in the figure's frame, with its pose applied once.
   * The stored chain without a pose retains the shared reference frames exactly.
   *
   * @param pose Joint rotations replacing the supplied chain's reference rotations.
   * @param chain Relative segment frames; absent, the stored f1 chain.
   * @evidence contracts/development/implementation.md#principled-implementation SegmentFrame.world composes this chain's parent transforms and the supplied joint rotations once; the stored unposed input reuses its exact reference result.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One reference-identity branch precedes the existing frame composer.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No segment is inferred, rescaled or replaced by the stored chain when an invocation supplies one.
   * @evidence contracts/development/common.md#meaningful-documentation Names relative-chain input, figure-frame output and single pose application.
   * @evidence contracts/development/implementation.md#efficient-algorithms The unchanged stored reference is constant work; other inputs retain SegmentFrame.world's one traversal of the chain and frame map.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Only the identical stored chain with no pose reuses REFERENCE; a supplied chain is composed independently.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns the reference map or a call-owned map; no new module cache or process is retained.
   */
  export function frames(
    pose?: IAutoMovieHumanF1Placement.IPose,
    chain: readonly IAutoMovieHumanSegmentJoint[] | undefined = undefined,
  ): IAutoMovieHumanF1Placement.IFrames {
    return humanF1PlacementFrames(pose, chain);
  }

  /** One segment's frame; a name the tree lacks is refused. */
  export function frame(
    name: string,
    at: IAutoMovieHumanF1Placement.IFrames | undefined = undefined,
  ): IAutoMovieHumanSegmentFrame {
    return humanF1PlacementFrame(name, at);
  }

  /** A stored point in the figure's frame, mm: `o + A q` in its segment's frame, `q` the stored coordinates or the person's (`locals`). */
  export function point(name: string, at: IAutoMovieHumanF1Placement.IFrames | undefined = undefined, locals?: IAutoMovieHumanF1Placement.ILocals): AutoMovieVector3Tuple {
    return humanF1PlacementPoint(name, at, locals);
  }

  /** A stored polyline in the figure's frame: the points `<name>.0`, `<name>.1` and so on. */
  export function points(name: string, at: IAutoMovieHumanF1Placement.IFrames | undefined = undefined): AutoMovieVector3Tuple[] {
    return humanF1PlacementPoints(name, at);
  }

  /** A stored direction in the figure's frame: `A q` in its segment's frame. */
  export function direction(
    name: string,
    at: IAutoMovieHumanF1Placement.IFrames | undefined = undefined,
  ): AutoMovieVector3Tuple {
    return humanF1PlacementDirection(name, at);
  }

  /** A family's path in the figure's frame: the centres `AutoMovieHumanF1Placing.PATHS` names for it, at the person's coordinates when `locals` is given. */
  export function path(family: string, at: IAutoMovieHumanF1Placement.IFrames | undefined = undefined, locals?: IAutoMovieHumanF1Placement.ILocals): AutoMovieVector3Tuple[] {
    return humanF1PlacementPath(family, at, locals);
  }

  /**
   * The segment each straight run of a family's path lies on, run `k` between centres `k` and `k + 1`: the bone that ends at the run's
   * far centre, which is that centre's segment, or that segment's parent when the centre is the segment's own origin (the elbow centre
   * ends the humerus's run and is the forearm's origin).
   */
  export function runs(family: string): string[] {
    return humanF1PlacementRuns(family);
  }

  /**
   * A family placed at a pose: its `centres`, its `up` and each relief's `axis` and `turn` read from the table through the posed frames,
   * by the family's and the reliefs' own names, and every other field as given. A family derived from a stored one (other tips, a phase
   * rule) keeps its name and is placed the same; a twin is the reflection of the placed family, never placed itself. A family whose
   * path has another count of centres than the table names for it was laid on another path and is refused.
   */
  export function place(
    family: IAutoMovieHumanConicLoft.IFamily,
    at: IAutoMovieHumanF1Placement.IFrames | undefined = undefined,
  ): IAutoMovieHumanConicLoft.IFamily {
    return humanF1PlacementPlace(family, at);
  }

  /**
   * `place` with the map of the family's stations from the reference pose to the pose, null where it is the identity: a station
   * constant read along a posed family (where a band lands, where a face ends) goes through it.
   *
   * @param family A stored family, or one derived from it that keeps its name, path and stations.
   * @param locals The person's coordinates of the path's centres in their segments' frames; absent, the stored ones.
   */
  export function repose(
    family: IAutoMovieHumanConicLoft.IFamily,
    at: IAutoMovieHumanF1Placement.IFrames | undefined = undefined,
    locals?: IAutoMovieHumanF1Placement.ILocals,
  ): IAutoMovieHumanConicPose.IReposeResult {
    return humanF1PlacementRepose(family, at, locals);
  }
}
