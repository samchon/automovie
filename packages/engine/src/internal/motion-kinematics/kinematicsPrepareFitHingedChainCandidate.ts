import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedArticulation,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieJointRotationFrame,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieSolvedChainPlant,
  IAutoMovieSwivelArcs,
  IAutoMovieSwivelNear,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineDistalEndSwivelReadings } from "../../kinematics/AutoMovieEngineDistalEndSwivelReadings";
import type { AutoMovieEngineDistalTwistSwivelRange } from "../../kinematics/AutoMovieEngineDistalTwistSwivelRange";
import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineSwingTwistRange } from "../../kinematics/AutoMovieEngineSwingTwistRange";
import { AutoMovieEngineSwivelArcs } from "../../kinematics/AutoMovieEngineSwivelArcs";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionKinematics } from "../../motion/AutoMovieEngineMotionKinematics";
import { AutoMovieEngineRomTolerance } from "../../rom/AutoMovieEngineRomTolerance";
import { prepareDistalTwistRange } from "../distal-twist/prepareDistalTwistRange";
import { prepareHingedArmArticulation } from "../hinged-arm-articulation/prepareHingedArmArticulation";
import type { IRequest as IFitHingedClosedRootsRequest } from "../hinged-arm-fit/fit-hinged-closed-roots/IRequest";
import type { IScore as IFitHingedClosedRootsScore } from "../hinged-arm-fit/fit-hinged-closed-roots/IScore";
import type { ISolved as IFitHingedClosedRootsSolved } from "../hinged-arm-fit/fit-hinged-closed-roots/ISolved";
import { prepareFitHingedClosedRoots } from "../hinged-arm-fit/fit-hinged-closed-roots/prepareFitHingedClosedRoots";
import { SIDED as HINGED_CHAIN_SIDE_SIDED } from "../hinged-arm-fit/hinged-chain-side/SIDED";
import { prepareBound as hingedChainSidePrepareBound } from "../hinged-arm-fit/hinged-chain-side/prepareBound";
import { preparePeak as hingedChainSidePreparePeak } from "../hinged-arm-fit/hinged-chain-side/preparePeak";
import { prepareHingedReferenceInterval } from "../hinged-arm-fit/prepareHingedReferenceInterval";
import { prepareHingedRotationStart } from "../hinged-arm-fit/prepareHingedRotationStart";
import { prepareHingedTwistStart } from "../hinged-arm-fit/prepareHingedTwistStart";
import { preparePosedHingeSwing } from "../hinged-arm-fit/preparePosedHingeSwing";
import { readHingeRange } from "../hinged-arm-fit/readHingeRange";
import type { ISwivelJoint } from "../joint-rom/ISwivelJoint";
import { prepareBoxExcludedSwivels } from "../joint-rom/prepareBoxExcludedSwivels";
import { prepareBoxLeastSwivels } from "../joint-rom/prepareBoxLeastSwivels";
import { prepareDistalEndSwivelAdmitted } from "../joint-rom/prepareDistalEndSwivelAdmitted";
import { prepareDistalEndSwivelArcs } from "../joint-rom/prepareDistalEndSwivelArcs";
import { prepareDistalEndSwivelMiss } from "../joint-rom/prepareDistalEndSwivelMiss";
import { prepareDistalEndSwivelNearest } from "../joint-rom/prepareDistalEndSwivelNearest";
import { prepareHingedSwivelFeasible } from "../joint-rom/prepareHingedSwivelFeasible";
import { prepareImmobileAxisSwivels } from "../joint-rom/prepareImmobileAxisSwivels";
import { prepareReadsSwingTwistFrame } from "../joint-rom/prepareReadsSwingTwistFrame";
import { prepareHingedSwivelRank } from "../kinematics/hinged-swivel/prepareHingedSwivelRank";
import { clinicalDeviation } from "../pose-resolution/clinicalDeviation";
import type { IFitHingedChainCandidateRange } from "./IFitHingedChainCandidateRange";
import type { IFitHingedChainCandidateScoreResult } from "./IFitHingedChainCandidateScoreResult";
import type { IHingedAngles } from "./IHingedAngles";
import type { IHingedEnd } from "./IHingedEnd";
import type { IHingedMid } from "./IHingedMid";
import type { IHingedMiss } from "./IHingedMiss";
import type { IHingedPoser } from "./IHingedPoser";
import type { IHingedReading } from "./IHingedReading";
import type { IHingedSearch } from "./IHingedSearch";
import type { IHingedStart } from "./IHingedStart";
import { INSIDE_SWIVEL } from "./INSIDE_SWIVEL";
import { kinematicsPrepareFitHingedRotationError } from "./kinematicsPrepareFitHingedRotationError";
import { overlappingArcs } from "./overlappingArcs";
import { prepareHingedEnd } from "./prepareHingedEnd";
import { startAt } from "./startAt";

interface IHingedCandidateRigCache {
  readonly upperBone: IAutoMovieFitChainToTargetProps["chain"]["upper"];
  readonly lowerBone: IAutoMovieFitChainToTargetProps["chain"]["lower"];
  readonly effectorBone: IAutoMovieFitChainToTargetProps["chain"]["effector"];
  readonly upperBasis: IAutoMovieJointAxes;
  readonly lowerBasis: IAutoMovieJointAxes;
  readonly upperFrame: IAutoMovieRestFrame | undefined;
  readonly lowerFrame: IAutoMovieRestFrame | undefined;
  readonly upperConstraint: IAutoMovieJointConstraint | null;
  readonly lowerConstraint: IAutoMovieJointConstraint | null;
  readonly upperRange: IAutoMovieJointRotationFrame | undefined;
  readonly endBasis: IAutoMovieJointAxes;
  readonly endFrame: IAutoMovieRestFrame | undefined;
  readonly endConstraint: IAutoMovieJointConstraint | null;
  readonly endRestInverseX: number;
  readonly endRestInverseY: number;
  readonly endRestInverseZ: number;
  readonly endRestInverseW: number;
  readonly effectorOffsetX: number;
  readonly effectorOffsetY: number;
  readonly effectorOffsetZ: number;
  readonly scoreUpper: (
    q: IAutoMovieQuaternion,
  ) => AutoMovieEngineKinematicsJointRotation.IScore;
  readonly decomposeLower: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles;
  readonly upperRotated: boolean;
  readonly along: IAutoMovieVector3 | null;
  readonly pointed: AutoMovieEngineDistalEndSwivelReadings.IProps | null;
  readonly forward: 1 | -1;
  readonly distalAlongTwist: boolean;
  readonly rootJoint: ISwivelJoint;
  feasible?: (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ) => IAutoMovieSwivelArcs.IArc[] | "all";
  excluded?: (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ) => (low: number, high: number) => boolean;
  least?: (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ) => number[] | null;
  immobile?: (
    rotation: (swivel: number) => IAutoMovieQuaternion,
  ) => number[] | null;
  boxArcs?: (
    direction: (swivel: number) => IAutoMovieVector3,
  ) => IAutoMovieSwivelArcs.IArc[] | "all" | null;
  endReadings?: AutoMovieEngineDistalEndSwivelReadings.IReader | null;
  boxMiss?: (
    direction: (swivel: number) => IAutoMovieVector3,
  ) => IHingedMiss | null;
}

const HINGED_CANDIDATE_RIG_CACHE: WeakMap<object, IHingedCandidateRigCache> =
  new WeakMap();

/**
 * The hinged chain's candidate: `prepareHingedArmArticulation`'s swivel sweep with
 * each candidate decomposed through the prepared clinical domains, scored first
 * by the rig's ROM overshoot plus the request's `obstruction` of the
 * candidate's mid and end joints, and then by one continuous cost: the
 * requested effector rotation's error in degrees (when one is requested), plus
 * two degrees per unit of the mid joint's swing away from the bend hint's side
 * of the root-to-target axis (`1 - cos`; without a hint, the side the posed
 * hinge already bends toward, see `preparePosedHingeSwing`), plus, when the request
 * carries a `referencePose` (a grid-free reference such as the solution at a
 * contact event, never the previous frame, so a pose stays a pure function of
 * time), the degrees the root and mid joints turn away from it, with the
 * clinical effort as a vanishing tie-break. The cost is continuous in the
 * target, so the chosen swivel moves continuously as a target moves and jumps
 * only where two separate minima tie exactly; the reference term then decides
 * the tie toward the reference's side. The weights are provisional, as no
 * source fixes them. Under this continuous cost the cold fit starts in closed
 * form: without a requested rotation at the side term's peak, the pole of
 * two-bone IK (`hingedChainSide.preparePeak`), which alone answers when no reference
 * or obstruction is asked; with one, at the swivel needing the least end-joint
 * articulation (`prepareHingedRotationStart`, or `prepareHingedTwistStart` on a limb whose
 * mid segment twists distally). It searches locally and keeps a legal result
 * whose rotation is met; the full sweep runs otherwise and when the limb has no
 * side. Before either, a requested rotation on a limb without distal twist
 * whose end joint has one immobile axis (an ankle) is answered with no search:
 * such a joint takes the rotation only where the rotation demanded of it reads
 * that axis neutral, at most two swivels a bend branch in closed form
 * (`prepareImmobileAxisSwivels`), and the best of them under the same score is the fit
 * when it is legal and the rotation is met. A limb whose mid segment twists
 * distally (an arm) offers one candidate the same way: the swivel nearest the
 * hint's pole that its end joint's box (`prepareDistalEndSwivelArcs`) and its mid
 * segment's twist range (`AutoMovieEngineDistalTwistSwivelRange`) both admit, an interval end
 * in closed form (`prepareDistalEndSwivelNearest`); with a reference pose, the box's
 * alone, since the reference's turn then ranks beside the hint. Where that
 * candidate does not answer, the sweep is bounded from below by the least the
 * end joint must miss the rotation by at each swivel (`prepareDistalEndSwivelMiss`)
 * or, when greater, the least the mid segment's twist range must
 * (`AutoMovieEngineDistalTwistSwivelRange`'s miss), besides the hint's side, so a rotation no
 * swivel lets the wrist take is fitted by scoring only the swivels near the
 * least miss, with the full sweep's choice. One degree of joint turn from the
 * reference counts as much as one degree of effector error (times the request's
 * `referenceWeight`, 1 when omitted), so the reference's side is kept unless a
 * turn buys at least as much accuracy; and the hint's side is worth 2 degrees
 * per unit of `1 - cos` (4 degrees for the opposite side), enough to decide
 * between otherwise equal swivels while never outweighing a visible effector
 * error. A request continuing a nearby fit (`near`) refines that fit's seed
 * instead of sweeping, and the candidate carries the seed it was chosen at. A
 * request whose bend is the place a completed elbow search chose (`placed`)
 * searches locally from that place's pole and answers there when legal,
 * sweeping only where it is not. A request with a `strain` ranks the swivels by
 * task priority instead (Siciliano and Slotine 1991): legality, then the hand's
 * rotation error, two errors in one bucket of the joints' tolerance
 * (`AutoMovieEngineRomTolerance`) being one (a quantisation, so the ranking is transitive and
 * its choice independent of the order candidates are met in; the rotation's
 * certified miss bounds that first key, so swivels whose miss lies in a later
 * bucket are not scored), then the turn from a `referencePose` when one is
 * given (which keeps a stroke's side), else the strain, with no bend hint; the
 * candidate carries the value it was chosen by, so a caller ranking keys by
 * their fits reads one continuous value (Berge's maximum theorem) instead of a
 * measure taken at another search's argmin. Under that ranking a candidate at a
 * swivel where the closed form shows the rotation met (inside the end joint's
 * box arcs, its mid segment's twist inside its range) is ranked in the first
 * bucket without its error being measured; the chosen candidate's error is
 * measured for the value, and a choice whose measured bucket differs from the
 * one it was ranked by is searched again with every error measured. A continued
 * fit tries the closed-form candidates lying by its seed before refining it
 * (`hingedSwivelNear`), on a limb with an immobile end axis the root of that
 * axis nearest its seed, so a knee keeps the side its seed chose (Tolani,
 * Goswami and Badler 2000, section 3.2.4, the feasible swivel nearest the
 * desired one), and a cold fit whose rotation's certified miss exceeds the
 * tolerance at every swivel skips the pole start that could not be accepted. A
 * continued fit starts inside the root's feasible interval overlapping its
 * seed's (`prepareHingedSwivelFeasible`) and the admitted arc overlapping its seed's,
 * and reports an interval's vanishing instead of jumping to another. A cold fit
 * with no obstruction whose root's box refuses every swivel (a hip whose
 * flexion the target takes past its range on the whole swivel circle) has no
 * legal candidate: its least overshoot is searched for from the swivels at
 * which each limit of the box is least violated (`prepareBoxLeastSwivels`, Tolani,
 * Goswami and Badler 2000, section 3.2.3), not by the sweep.
 * @param source The fit request without its target, with merged axes.
 * @param prepared The chain's preparation.
 * @param axes The mid bone's axes; its flexion is the hinge.
 * @param rotation A requested effector rotation, ranked before the hint's side
 * when given.
 * @param rig The rig of the same unchanged source workspace, carrying the upper
 * joint's prepared swing region; source-only basis, reference, hinge range
 * and posed swing are shared, while every candidate score and callback
 * remains target-local.
 * @returns The reader of a target with its seeds: the candidate, or null for a
 * degenerate chain.
 */
export function kinematicsPrepareFitHingedChainCandidate(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  prepared: IAutoMoviePreparedChainPlant,
  axes: IAutoMovieJointAxes,
  rotation: IAutoMovieQuaternion | undefined,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
): (goal: AutoMovieEngineMotionKinematics.IHingedChainGoal) => IAutoMovieSolvedChainPlant | null {
  const { obstruction, referencePose, strain } = source;
  const turn: AutoMovieEngineMotionKinematics.IHingedRotationError | null =
    rotation === undefined
      ? null
      : kinematicsPrepareFitHingedRotationError(
          source,
          prepared,
          axes,
          rotation,
          rig,
        );
  const root: IAutoMovieVector3 = prepared.upper.worldPosition;

  // Across the line from the root along a unit axis.
  function across(
    axis: IAutoMovieVector3,
    p: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(p, root);
    return AutoMovieEngineVector3.subtract(
      v,
      AutoMovieEngineVector3.scale(axis, AutoMovieEngineVector3.dot(v, axis)),
    );
  }
  const hintPoint: IAutoMovieVector3 =
    source.bend ??
    AutoMovieEngineVector3.subtract(
      root,
      preparePosedHingeSwing(source, prepared, axes)(source.pose),
    );

  // The mid joint's offset across the root-to-target axis at a swivel of a
  // branch whose root rotation `upper` gives, read by the side bound and pole.
  const offsetOf =
    (
      axis: IAutoMovieVector3,
      upper: (swivel: number) => IAutoMovieQuaternion,
    ): ((swivel: number) => IAutoMovieVector3) =>
    (swivel: number): IAutoMovieVector3 =>
      across(
        axis,
        AutoMovieEngineVector3.add(
          root,
          AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.multiply(
              prepared.upper.worldRotation,
              upper(swivel),
            ),
            prepared.lowerOffset,
          ),
        ),
      );

  // How far the mid joint's offset leaves the hint's side, weighing as it
  // leaves the line to the target: a straight limb has no side, and a
  // rounding-sized offset's direction must not rank swivels.
  function awayFrom(
    axis: IAutoMovieVector3,
    side: IAutoMovieVector3,
    mid: IAutoMovieVector3,
  ): number {
    const offset: IAutoMovieVector3 = across(axis, mid);
    const off: number = AutoMovieEngineVector3.length(offset);
    return off >= 1e-12
      ? (1 -
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.scale(offset, 1 / off),
            side,
          )) *
          Math.min(1, off / HINGED_CHAIN_SIDE_SIDED)
      : 0;
  }

  // Each basis is admitted and normalized once for the whole sweep; the
  // candidates differ only in their rotation.
  const upperBasis: IAutoMovieJointAxes = rig.basis(
    source.chain.upper,
    "decomposeJointRotation axes",
  );
  const lowerBasis: IAutoMovieJointAxes = rig.basis(
    source.chain.lower,
    "decomposeJointRotation axes",
  );
  const upperFrame: IAutoMovieRestFrame | undefined =
    source.restFrames?.[source.chain.upper];
  const lowerFrame: IAutoMovieRestFrame | undefined =
    source.restFrames?.[source.chain.lower];
  const distal: boolean = lowerBasis.twistPlacement === "distal";
  const upperConstraint: IAutoMovieJointConstraint | null =
    prepared.upperDomain.constraint;
  const upperRange: IAutoMovieJointRotationFrame | undefined =
    upperConstraint === null ||
    upperConstraint.swingTwist === undefined ||
    upperConstraint.swingTwist === null
      ? undefined
      : (rig.upperRange ??
          AutoMovieEngineSwingTwistRange.of(source.chain.upper));
  const end: IHingedEnd = prepareHingedEnd(source, rig);

  // Reuse rig-only joint decompositions and swivel-chart preparations across
  // poses and targets sharing one prepared chain rig (pinocchio model/data).
  const rigCacheKey: object = rig.clamp;
  let rigCache: IHingedCandidateRigCache | undefined =
    HINGED_CANDIDATE_RIG_CACHE.get(rigCacheKey);
  if (
    rigCache === undefined ||
    rigCache.upperBone !== source.chain.upper ||
    rigCache.lowerBone !== source.chain.lower ||
    rigCache.effectorBone !== source.chain.effector ||
    rigCache.upperBasis !== upperBasis ||
    rigCache.lowerBasis !== lowerBasis ||
    rigCache.upperFrame !== upperFrame ||
    rigCache.lowerFrame !== lowerFrame ||
    rigCache.upperConstraint !== upperConstraint ||
    rigCache.lowerConstraint !== prepared.lowerDomain.constraint ||
    rigCache.upperRange !== upperRange ||
    rigCache.endBasis !== end.basis ||
    rigCache.endFrame !== end.frame ||
    rigCache.endConstraint !== end.constraint ||
    rigCache.endRestInverseX !== end.restInverse.x ||
    rigCache.endRestInverseY !== end.restInverse.y ||
    rigCache.endRestInverseZ !== end.restInverse.z ||
    rigCache.endRestInverseW !== end.restInverse.w ||
    rigCache.effectorOffsetX !== prepared.effectorOffset.x ||
    rigCache.effectorOffsetY !== prepared.effectorOffset.y ||
    rigCache.effectorOffsetZ !== prepared.effectorOffset.z
  ) {
    const length: number = AutoMovieEngineVector3.length(
      prepared.effectorOffset,
    );
    const along: IAutoMovieVector3 | null =
      length > 1e-12
        ? AutoMovieEngineVector3.scale(prepared.effectorOffset, 1 / length)
        : null;
    const pointed: AutoMovieEngineDistalEndSwivelReadings.IProps | null =
      along === null
        ? null
        : {
            basis: end.basis,
            frame: end.frame,
            constraint: end.constraint,
            axis: AutoMovieEngineQuaternion.rotateVector(
              end.restInverse,
              along,
            ),
          };
    const distalAlongTwist: boolean =
      along !== null &&
      distal &&
      Math.abs(
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.normalize(lowerBasis.twist),
          along,
        ),
      ) >
        1 - 1e-9;
    const forward: 1 | -1 =
      along !== null && AutoMovieEngineVector3.dot(lowerBasis.twist, along) > 0
        ? 1
        : -1;
    const rootJoint: ISwivelJoint = {
      basis: upperBasis,
      frame: upperFrame,
      constraint: upperConstraint,
      joint:
        rig.upperRange ?? AutoMovieEngineSwingTwistRange.of(source.chain.upper),
    };
    rigCache = {
      upperBone: source.chain.upper,
      lowerBone: source.chain.lower,
      effectorBone: source.chain.effector,
      upperBasis,
      lowerBasis,
      upperFrame,
      lowerFrame,
      upperConstraint,
      lowerConstraint: prepared.lowerDomain.constraint,
      upperRange,
      endBasis: end.basis,
      endFrame: end.frame,
      endConstraint: end.constraint,
      endRestInverseX: end.restInverse.x,
      endRestInverseY: end.restInverse.y,
      endRestInverseZ: end.restInverse.z,
      endRestInverseW: end.restInverse.w,
      effectorOffsetX: prepared.effectorOffset.x,
      effectorOffsetY: prepared.effectorOffset.y,
      effectorOffsetZ: prepared.effectorOffset.z,
      scoreUpper:
        AutoMovieEngineKinematicsJointRotation.prepareScoreDecomposedJointRotation(
          upperBasis,
          upperFrame,
          prepared.upperDomain,
        ),
      decomposeLower:
        AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
          lowerBasis,
          lowerFrame,
          prepared.lowerDomain,
        ),
      upperRotated:
        upperRange !== undefined &&
        prepareReadsSwingTwistFrame(upperRange)(upperBasis, upperFrame),
      along,
      pointed,
      forward,
      distalAlongTwist,
      rootJoint,
    };
    HINGED_CANDIDATE_RIG_CACHE.set(rigCacheKey, rigCache);
  }
  const {
    scoreUpper,
    decomposeLower,
    upperRotated,
    along,
    pointed,
    forward,
    distalAlongTwist,
    rootJoint,
  }: IHingedCandidateRigCache = rigCache;

  // The root's angles with the overshoot the decomposition's chart choice
  // scored for them (`prepareScoreDecomposedJointRotation`), the root's gate
  // sum where its constraint is ungated.
  function decomposed(upper: IAutoMovieQuaternion): IHingedAngles {
    const { angles, overshoot }: AutoMovieEngineKinematicsJointRotation.IScore =
      scoreUpper(upper);
    return {
      joint: {
        bone: source.chain.upper,
        flexion: angles.flexion,
        abduction: angles.abduction,
        twist: angles.twist,
      },
      overshoot,
    };
  }
  const upperReference: IAutoMovieQuaternion | null = rig.reference(
    source.chain.upper,
  );
  const lowerReference: IAutoMovieQuaternion | null = rig.reference(
    source.chain.lower,
  );

  // The reference's weight; a negative one is refused by each solve
  // (`IRig.referenceWeight`).
  const anchor: number = source.referenceWeight ?? 1;
  function apart(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion | null,
  ): number {
    return b === null
      ? 0
      : (AutoMovieEngineQuaternion.angleAfterNormalize(a, b) * 180) / Math.PI;
  }

  // The gate's axes, clinical frame and constraint are fixed for every swivel
  // here.
  const upperOvershoot: (
    joint: IAutoMovieJointPose,
    rotation?: IAutoMovieQuaternion,
  ) => number = rig.overshoot(source.chain.upper);

  // A root gated by swing and twist reads its range on the candidate's own
  // rotation where the angles are decomposed on the range's own basis and
  // rest frame (`prepareReadsSwingTwistFrame`), so the scan composes nothing
  // back.

  // Such a root's range reads its rotation alone, so under task priority,
  // which weighs no clinical effort, its angles are needed by the answer
  // alone: a candidate's are not decomposed, the chosen one's are where its
  // record is made. The continuous cost's effort tie-break reads them for
  // every candidate: near an optimum the refinement's neighbours differ by
  // less than a billionth of the most two joints' efforts can be, so no
  // certified band leaves them unread.
  const rotatedOvershoot:
    | ((rotation: IAutoMovieQuaternion) => number)
    | null =
    !upperRotated || strain === undefined
      ? null
      : rig.rotatedOvershoot(source.chain.upper);
  const lowerOvershoot: (joint: IAutoMovieJointPose) => number =
    rig.overshoot(source.chain.lower);

  // What depends on the mid rotation alone.
  function midOf(lower: IAutoMovieQuaternion): IHingedMid {
    const read: IAutoMovieResolvedJointAngles = decomposeLower(lower);
    const joint: IAutoMovieJointPose = {
      bone: source.chain.lower,
      flexion: read.flexion,
      abduction: read.abduction,
      twist: read.twist,
    };
    return {
      joint,
      overshoot: lowerOvershoot(joint),
      effort: clinicalDeviation({
        flexion: joint.flexion ?? 0,
        abduction: joint.abduction ?? 0,
        twist: joint.twist ?? 0,
      }),
      turned: apart(lower, lowerReference),
    };
  }
  const range: IFitHingedChainCandidateRange | null = rig.hingeRange(
    (): IFitHingedChainCandidateRange | null =>
      readHingeRange(source, prepared, axes, lowerBasis),
  );

  // The chart choice scores an ungated root by the gate's own sum on the
  // same constraint the root's scorer reads, so that sum is its overshoot.
  const scoredByChart: boolean =
    !upperRotated &&
    rig.domain(source.chain.upper).constraint ===
      prepared.upperDomain.constraint;

  // What a candidate reads besides the hint's side: its root's angles, its
  // mid joint's place, its overshoot, effort and turn from the reference.
  // A root whose range reads its rotation leaves its angles unread unless
  // the caller needs them at once (`full`).
  function reading(
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
    sided: boolean,
    full: boolean,
  ): IHingedReading;
  function reading(
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
    sided: boolean,
    full: boolean,
    legalOnly: boolean,
  ): IHingedReading | null;
  function reading(
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
    sided: boolean,
    full: boolean,
    legalOnly: boolean = false,
  ): IHingedReading | null {
    const angles: IHingedAngles | undefined =
      rotatedOvershoot !== null && !full ? undefined : decomposed(upper);
    const u: IAutoMovieJointPose | undefined = angles?.joint;
    const known: IHingedMid = midOf(lower);

    function jointOvershoot(): number {
      return (
        (u === undefined
          ? rotatedOvershoot!(upper)
          : scoredByChart && angles!.overshoot !== undefined
            ? angles!.overshoot
            : upperOvershoot(u, upperRotated ? upper : undefined)) +
        known.overshoot
      );
    }
    const admitted: number | undefined =
      legalOnly && obstruction === undefined ? jointOvershoot() : undefined;
    if (admitted !== undefined && admitted !== 0) return null;

    // Task priority reads no hint midpoint. A reference also replaces its
    // strain callback, leaving world frames only to rotation or obstruction.
    const needsMid: boolean =
      obstruction !== undefined ||
      (strain === undefined && sided);
    const needsAbove: boolean =
      obstruction !== undefined ||
      turn !== null ||
      (strain !== undefined && referencePose === undefined);
    const turnedUpper: IAutoMovieQuaternion | undefined =
      needsMid || needsAbove
        ? AutoMovieEngineQuaternion.multiply(
            prepared.upper.worldRotation,
            upper,
          )
        : undefined;
    const above: IAutoMovieQuaternion | undefined = needsAbove
      ? AutoMovieEngineQuaternion.multiply(turnedUpper!, prepared.lowerRotation)
      : undefined;
    const lowerWorld: IAutoMovieQuaternion | undefined =
      obstruction === undefined
        ? undefined
        : AutoMovieEngineQuaternion.multiply(above!, lower);
    const mid: IAutoMovieVector3 | undefined = needsMid
      ? AutoMovieEngineVector3.add(
          root,
          AutoMovieEngineQuaternion.rotateVector(
            turnedUpper!,
            prepared.lowerOffset,
          ),
        )
      : undefined;
    const blocked: number =
      obstruction === undefined
        ? 0
        : obstruction(
            mid!,
            AutoMovieEngineVector3.add(
              mid!,
              AutoMovieEngineQuaternion.rotateVector(
                lowerWorld!,
                prepared.effectorOffset,
              ),
            ),
          );
    // Angles are left unread only under task priority, whose effort is 0;
    // the effort is `clinicalDeviation`'s sum, read off the record.
    let effort: number = 0;
    if (strain === undefined) {
      const f: number = u!.flexion ?? 0;
      const a: number = u!.abduction ?? 0;
      const t: number = u!.twist ?? 0;
      effort = f * f + a * a + t * t + known.effort;
    }
    // A fresh record, which its readers take apart at once: one the
    // compiler can keep in registers, where a shared record refilled each
    // candidate cost the fits of the punch and rod scenes time.
    return {
      joint: u,
      mid,
      above,
      lowerWorld,
      effort,
      overshoot: (admitted ?? jointOvershoot()) + blocked,
      turned:
        strain === undefined
          ? anchor * (apart(upper, upperReference) + known.turned)
          : 0,
      midTurn: known.turned,
    };
  }

  // Where the mid segment points in the requested rotation's frame at a
  // swivel of a branch (`AutoMovieEngineDistalEndSwivelReadings`), read by the
  // closed-form candidate and by the sweep's bound alike.
  const back: IAutoMovieQuaternion | null =
    rotation === undefined
      ? null
      : AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.normalize(rotation),
        );

  // The mid bone's world rotation at a swivel's pose.
  function lowerWorldOf(
    at: AutoMovieEngineHingedArmSwivel.IPoseResult,
  ): IAutoMovieQuaternion {
    return AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          prepared.upper.worldRotation,
          at.upper,
        ),
        prepared.lowerRotation,
      ),
      at.lower,
    );
  }
  const pointing =
    (posed: IHingedPoser): ((swivel: number) => IAutoMovieVector3) =>
    (swivel: number): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        back!,
        AutoMovieEngineQuaternion.rotateVector(
          lowerWorldOf(posed(swivel)),
          along!,
        ),
      );

  // Whether the hand's rotation error has a closed-form lower bound: a
  // requested rotation on a limb whose mid segment twists distally about
  // the line to its end, so that no twist moves where the segment points
  // (the bound's premise; a twist axis off that line by an angle would move
  // the direction by up to twice it).
  const missed: boolean = rotation !== undefined && distalAlongTwist;

  // The swivels of a branch at which the requested rotation reads the end
  // joint's immobile axis neutral (`prepareImmobileAxisSwivels`): the
  // closed-form candidates of a cold fit and the start of a continued one.
  function immobileRoots(posed: IHingedPoser): number[] | null {
    const immobile: (
      rotation: (swivel: number) => IAutoMovieQuaternion,
    ) => number[] | null = (rigCache!.immobile ??=
      prepareImmobileAxisSwivels({
        basis: end.basis,
        frame: end.frame,
        constraint: end.constraint,
      }));
    return immobile((swivel: number): IAutoMovieQuaternion =>
      AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          end.restInverse,
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(lowerWorldOf(posed(swivel))),
            rotation!,
          ),
        ),
      ),
    );
  }

  // A branch's arcs of swivels the end joint's box refuses, kept `INSIDE`
  // the box (`prepareDistalEndSwivelArcs`), read by the closed-form candidate,
  // the continued fit's start and the shown test alike. Null where the mid
  // segment has no direction.
  function arcsOf(
    posed: IHingedPoser,
  ): IAutoMovieSwivelArcs.IArc[] | "all" | null {
    if (pointed === null || back === null || !distal) return null;
    const boxArcs: (
      direction: (swivel: number) => IAutoMovieVector3,
    ) => IAutoMovieSwivelArcs.IArc[] | "all" | null = (rigCache!.boxArcs ??=
      prepareDistalEndSwivelArcs({
        ...pointed,
        margin: -INSIDE_SWIVEL,
      }));
    return boxArcs(pointing(posed));
  }

  // A branch's twist-range reading (`prepareDistalTwistRange`), read by the
  // closed-form candidate and by the sweep's bound alike.
  let twistRangeCache: ReturnType<typeof prepareDistalTwistRange> | undefined;
  function twisting(
    posed: IHingedPoser,
  ): AutoMovieEngineDistalTwistSwivelRange.IRange | null {
    twistRangeCache ??= prepareDistalTwistRange({
      prepared,
      axis: lowerBasis.twist,
      frame: lowerFrame?.twist,
      flexion: end.basis.flexion,
      fixed: rig.distalTwist(),
    });
    return twistRangeCache({ posed, rotation: rotation! });
  }

  // The twist range's own lower bound of the rotation's miss on a branch;
  // null when either joint's analysis does not apply. Read only where
  // `missed` holds, so the mid segment's twist axis lies along it.
  function twistMiss(posed: IHingedPoser): IHingedMiss | null {
    const range: AutoMovieEngineDistalTwistSwivelRange.IRange | null =
      twisting(posed);
    if (range === null || !missed) return null;
    const endReadings: AutoMovieEngineDistalEndSwivelReadings.IReader | null =
      rigCache!.endReadings !== undefined
        ? rigCache!.endReadings
        : (rigCache!.endReadings = AutoMovieEngineDistalEndSwivelReadings.prepare(
            pointed!,
          ));
    if (endReadings === null) return null;
    return range.miss(
      endReadings.abduction ?? [-90, 90],
      endReadings.sense === forward ? 1 : -1,
    );
  }

  // A branch's certified lower bound of the rotation's miss, read by the
  // sweep's bound and by the pole start's certificate alike.
  // The miss is bounded twice, by what the end joint's box cannot take of
  // where the mid segment points (`prepareDistalEndSwivelMiss`) and by what
  // the mid segment's twist range cannot take of the twist left to it
  // (`AutoMovieEngineDistalTwistSwivelRange`'s miss): a rotation no swivel
  // meets fails one or the other at every swivel, and the greater of two lower
  // bounds is one.
  function missOf(posed: IHingedPoser): IHingedMiss | null {
    const boxMiss: (
      direction: (swivel: number) => IAutoMovieVector3,
    ) => IHingedMiss | null = (rigCache!.boxMiss ??=
      prepareDistalEndSwivelMiss(pointed!));
    const boxed: IHingedMiss | null = boxMiss(pointing(posed));
    const twisted: IHingedMiss | null =
      boxed === null ? null : twistMiss(posed);
    return boxed === null || twisted === null
      ? boxed
      : (low: number, high: number): number =>
          Math.max(boxed(low, high), twisted(low, high));
  }

  // Whether the two end joints show the requested rotation at a swivel of a
  // branch, in closed form: the swivel lies outside every arc the end joint's
  // box refuses, with `INSIDE` to spare (`prepareDistalEndSwivelArcs`), and the
  // twist the rotation leaves the mid segment exists and lies inside its range
  // (`AutoMovieEngineDistalTwistSwivelRange.IRange.admits`). That twist is then one of
  // the roots the distal twist's solve reads among its candidates, and the end
  // joint's demand at it lies inside its box, which its projection returns as
  // it is: the measured error is rounding, in the first bucket of any
  // tolerance. False where either analysis does not apply; prepared once a
  // branch.
  function showing(posed: IHingedPoser): (swivel: number) => boolean {
    const arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null = arcsOf(posed);
    const twist: AutoMovieEngineDistalTwistSwivelRange.IRange | null =
      arcs === null || arcs === "all" ? null : twisting(posed);
    return arcs === null || arcs === "all" || twist === null
      ? (): boolean => false
      : (at: number): boolean => {
          const turned: number = at - 360 * Math.floor(at / 360);
          for (const arc of arcs)
            if (arc.from <= turned && turned <= arc.to) return false;
          return twist.admits(at);
        };
  }

  // Under task priority with a requested rotation, the first key is the
  // bucket of the rotation's error, so a candidate the closed form shows to
  // meet the rotation needs no measured error to be ranked: its bucket is
  // the first. The chosen candidate's error is measured below, and a choice
  // whose measured bucket is not the one it was ranked by is searched again
  // with every error measured.
  const anchored: boolean =
    strain === undefined &&
    anchor > 0 &&
    (upperReference !== null || lowerReference !== null);
  const certifying: boolean = strain !== undefined && missed;

  // The root's feasible swivels on a branch (`prepareHingedSwivelFeasible`):
  // the intervals its limits leave, in closed form, the frame its overshoot
  // reads it in without a rig.
  function feasibleOf(
    posed: IHingedPoser,
  ): IAutoMovieSwivelArcs.IArc[] | "all" {
    const feasible: (
      rotation: (swivel: number) => IAutoMovieQuaternion,
    ) => IAutoMovieSwivelArcs.IArc[] | "all" = (rigCache!.feasible ??=
      prepareHingedSwivelFeasible(rootJoint));
    return feasible(
      (swivel: number): IAutoMovieQuaternion => posed(swivel).upper,
    );
  }

  // A continued seed kept inside the root's limits (Tolani, Goswami and
  // Badler 2000, section 3.2.3): the seed itself where a feasible interval
  // holds it, else the nearer end of the feasible interval overlapping the
  // seed's own (`IAutoMovieSwivelSeed.feasible`), the same connected
  // interval moved by the target. Where none overlaps it, the interval
  // vanished: null, reported (`IAutoMovieSwivelSeed.vanished`). A seed with
  // no interval of its own stays where it is.
  function feasibleStart(
    near: IAutoMovieSwivelNear,
    posed: IHingedPoser,
    swivel: number,
  ): number | null {
    const held: IAutoMovieSwivelArcs.IArc | undefined = near.feasible;
    if (held === undefined) return swivel;
    const arcs: IAutoMovieSwivelArcs.IArc[] | "all" = feasibleOf(posed);
    if (
      arcs === "all" ||
      AutoMovieEngineSwivelArcs.prepareHolding(arcs)(swivel) !== null
    )
      return swivel;
    for (const next of arcs) {
      if (!overlappingArcs(next, held)) continue;
      const shift: number =
        360 * Math.round(((next.from + next.to) / 2 - swivel) / 360);
      const from: number = next.from - shift;
      const to: number = next.to - shift;
      return Math.abs(from - swivel) <= Math.abs(to - swivel) ? from : to;
    }
    return null;
  }

  // A requested rotation on a limb whose mid segment twists distally is
  // continued in the arc of swivels its seed was admitted in, where the end
  // joint's box and the mid segment's twist range both admit the rotation
  // (Tolani, Goswami and Badler 2000, section 3.2.4): the start itself while
  // the arc still holds it, else the admitted swivel nearest it
  // (`prepareDistalEndSwivelNearest`) only where that swivel's arc overlaps
  // the seed's. Where none does, the arc vanished: null, reported, and
  // unreached as well where the nearest swivel is the box's alone, which
  // `prepareDistalEndSwivelNearest` returns only when no swivel admits the
  // rotation. A seed admitted in no arc follows an admitted swivel only
  // within the refinement's own bracket (`AutoMovieEngineHingedArmSwivel.reach`).
  function admittedStart(
    near: IAutoMovieSwivelNear,
    posed: IHingedPoser,
    swivel: number,
  ): IHingedStart {
    const arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null = arcsOf(posed);
    if (arcs === null) return startAt(swivel);
    const range: AutoMovieEngineDistalTwistSwivelRange.IRange | null =
      twisting(posed);
    const start: number | null =
      prepareDistalEndSwivelNearest(
        arcs,
        range,
      )(swivel);
    if (start === null || start === swivel) return startAt(swivel);
    const held: IAutoMovieSwivelArcs.IArc | undefined = near.admitted;
    if (held === undefined) {
      const turn: number = start - swivel;
      return startAt(
        Math.abs(turn - 360 * Math.round(turn / 360)) <=
          AutoMovieEngineHingedArmSwivel.reach(near)
          ? start
          : swivel,
      );
    }
    const around: IAutoMovieSwivelArcs.IArc | null =
      prepareDistalEndSwivelAdmitted(arcs, range)(start);

    // The interval around an admitted swivel always exists (resolution 0),
    // so none here means the start is not admitted: no swivel is.
    return around !== null && overlappingArcs(around, held)
      ? startAt(start)
      : { swivel: null, vanished: true, unreached: around === null };
  }

  // On a limb whose mid segment takes no distal twist and whose end joint
  // has an immobile axis (an ankle), the requested rotation holds only at
  // that axis's roots, at most two swivels a branch in closed form
  // (`prepareImmobileAxisSwivels`, Tolani, Goswami and Badler 2000, section
  // 3.2.3: an end-joint limit is a sinusoid of the swivel): the root nearest
  // the start, so a knee keeps the side the seed chose.
  function rootStart(posed: IHingedPoser, swivel: number): number {
    const roots: number[] | null = immobileRoots(posed);
    if (roots === null || roots.length === 0) return swivel;
    let best: number = swivel;
    let apart: number = Infinity;
    for (const root of roots) {
      const turn: number = root - swivel;
      const distance: number = Math.abs(turn - 360 * Math.round(turn / 360));
      if (distance < apart) {
        apart = distance;
        best = root;
      }
    }
    return best;
  }

  // A continued fit's start: the seed kept inside the root's feasible
  // interval, then inside the arc its requested rotation is admitted in or
  // at the immobile axis's root nearest it; a start the rotation moves out of
  // the feasible interval keeps the feasible one, which the ranking puts
  // first. Null where an interval vanished, the seed then refined alone.
  function continuedStart(
    near: IAutoMovieSwivelNear,
    posed: IHingedPoser,
    swivel: number,
  ): IHingedStart {
    const kept: number | null = feasibleStart(near, posed, swivel);
    if (kept === null)
      return { swivel: null, vanished: true, unreached: false };
    const start: IHingedStart =
      rotation === undefined
        ? startAt(kept)
        : distal
          ? admittedStart(near, posed, kept)
          : startAt(strain === undefined ? rootStart(posed, kept) : kept);
    const turned: number | null = start.swivel;
    if (turned === null || turned === kept || near.feasible === undefined)
      return start;
    const arcs: IAutoMovieSwivelArcs.IArc[] | "all" = feasibleOf(posed);
    return arcs === "all" ||
      AutoMovieEngineSwivelArcs.prepareHolding(arcs)(turned) !== null
      ? start
      : startAt(kept);
  }

  // The root's box, or its swing-twist range, refuses swivels its overshoot
  // can only score above zero, so the sweep spares them
  // (`prepareBoxExcludedSwivels`). The range is read in the frame the root's
  // overshoot reads it in without a rig.
  const excluded = (
    rotationFn: (swivel: number) => IAutoMovieQuaternion,
  ): ((low: number, high: number) => boolean) =>
    (rigCache!.excluded ??= prepareBoxExcludedSwivels(rootJoint))(rotationFn);

  // Where that refusal covers every swivel no candidate is legal, and the
  // least overshoot starts from the swivels at which each limit of the
  // root's box is least violated (`prepareBoxLeastSwivels`). An obstruction
  // adds a term those limits do not bound, so such a fit keeps the sweep.
  const least:
    | ((rotation: (swivel: number) => IAutoMovieQuaternion) => number[] | null)
    | null =
    obstruction === undefined
      ? (rotationFn: (swivel: number) => IAutoMovieQuaternion): number[] | null =>
          (rigCache!.least ??= prepareBoxLeastSwivels({
            basis: upperBasis,
            frame: upperFrame,
            constraint: upperConstraint,
          }))(rotationFn)
      : null;

  // The swivel a requested rotation starts from: a mid segment that twists
  // distally (a forearm) turns about its own axis for free, so its start
  // leaves the end joint the least swing (`prepareHingedTwistStart`).
  const rotationStart: ((posed: IHingedPoser) => number | null) | null =
    rotation === undefined
      ? null
      : distal
        ? prepareHingedTwistStart(prepared)(rotation)
        : prepareHingedRotationStart(prepared)(rotation);

  // Where the rotation's certified miss exceeds the joints' tolerance over
  // every step of a branch's turn, no swivel of the branch is met: the
  // measured error is never below that miss, so the pole start, accepted only
  // when met, is not run.
  function unmet(posed: IHingedPoser): boolean {
    const miss: IHingedMiss | null = missOf(posed);
    if (miss === null) return false;
    for (
      let low: number = 0;
      low < 360;
      low += AutoMovieEngineHingedArmSwivel.STEP
    )
      if (
        miss(low, low + AutoMovieEngineHingedArmSwivel.STEP) <=
        AutoMovieEngineRomTolerance
      )
        return false;
    return true;
  }
  const referenced: ReturnType<typeof prepareHingedReferenceInterval> =
    prepareHingedReferenceInterval(upperReference, anchor);

  // The hint side's peak on a branch, the pole of two-bone IK.
  function prepareSidePeak(
    axis: IAutoMovieVector3,
    side: IAutoMovieVector3,
  ): (posed: IHingedPoser) => number | null {
    const peak: (
      offset: (swivel: number) => IAutoMovieVector3,
    ) => number | null = hingedChainSidePreparePeak(side);
    return (posed: IHingedPoser): number | null =>
      peak(
        offsetOf(
          axis,
          (swivel: number): IAutoMovieQuaternion => posed(swivel).upper,
        ),
      );
  }

  // A branch's lower bound of the score's deviation.
  function prepareBound(
    axis: IAutoMovieVector3,
    side: IAutoMovieVector3 | null,
  ): (
    upper: (swivel: number) => IAutoMovieQuaternion,
    posed: IHingedPoser,
  ) => IHingedMiss {
    const sideBound: ReturnType<typeof hingedChainSidePrepareBound> | null =
      side === null || strain !== undefined
        ? null
        : hingedChainSidePrepareBound(side);
    return (
      upper: (swivel: number) => IAutoMovieQuaternion,
      posed: IHingedPoser,
    ): IHingedMiss => {
      const sided: IHingedMiss | null =
        sideBound === null ? null : sideBound(offsetOf(axis, upper));
      const miss: IHingedMiss | null = missed ? missOf(posed) : null;
      const geometric: IHingedMiss =
        sided === null
          ? (miss ?? ((): number => 0))
          : miss === null
            ? sided
            : (low: number, high: number): number =>
                sided(low, high) + miss(low, high);
      return anchored
        ? referenced(
            geometric,
            upper,
            lowerReference === null ? 0 : apart(posed(0).lower, lowerReference),
          )
        : geometric;
    };
  }

  // A distal twist carries the hand's turn about the forearm, so the wrist's
  // two angles are read off where the forearm points and each bound of its box
  // is an arc of swivels (`prepareDistalEndSwivelArcs`): the candidate is the
  // swivel inside the box nearest the hint's pole, or the least-swing start
  // without a hint. The forearm's own twist range admits an interval of
  // swivels too (`AutoMovieEngineDistalTwistSwivelRange`): the candidate is the
  // swivel nearest the desired one that both the box and that range admit. A
  // reference pose weighs a degree of turn from it like a degree of error, so
  // the admissible swivel nearest the pole is not its ranking's choice: such a
  // fit keeps the box's own candidate and the search behind it.
  function prepareClosedDistal(
    sidePeak: ((posed: IHingedPoser) => number | null) | null,
    twistStart: (posed: IHingedPoser) => number | null,
  ): (posed: IHingedPoser) => number[] | null {
    return (posed: IHingedPoser): number[] | null => {
      const arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null = arcsOf(posed);
      if (arcs === null) return null;
      const desired: number | null =
        (sidePeak === null ? null : sidePeak(posed)) ?? twistStart(posed);
      if (desired === null) return null;
      const nearest: number | null =
        prepareDistalEndSwivelNearest(
          arcs,
          referencePose !== undefined ? null : twisting(posed),
        )(desired);
      return nearest === null ? null : [nearest];
    };
  }

  // The arc a swivel's requested rotation is admitted in. The answer is
  // refined to the swivel's resolution, so it keeps the admitted arc it lies
  // within that of (`prepareDistalEndSwivelAdmitted`).
  function admittedAt(
    posed: IHingedPoser,
    swivel: number,
  ): IAutoMovieSwivelArcs.IArc | null {
    const arcs: IAutoMovieSwivelArcs.IArc[] | "all" | null = arcsOf(posed);
    return arcs === null
      ? null
      : prepareDistalEndSwivelAdmitted(
          arcs,
          twisting(posed),
          AutoMovieEngineHingedArmSwivel.RESOLUTION,
        )(swivel);
  }
  const rank: (deviation: number) => number = prepareHingedSwivelRank(
    AutoMovieEngineRomTolerance,
  );
  const geometry: IAutoMovieHingedArmSwivel.IPrepared =
    rig.hingedGeometry() ??
    AutoMovieEngineHingedArmSwivel.prepare({
      midOffset: prepared.lowerOffset,
      midRest: prepared.lowerRotation,
      endOffset: prepared.effectorOffset,
      hinge: axes.flexion,
    })(prepared.upper);

  // The search of a fit with a hint side and of one without.
  const tie: { tie?: number } =
    strain === undefined ? {} : { tie: AutoMovieEngineRomTolerance };
  const searchSided: IHingedSearch =
    prepareHingedArmArticulation({
      ...tie,
      ...(strain !== undefined
        ? {}
        : source.placed === true
          ? { placed: true }
          : turn === null &&
              referencePose === undefined &&
              obstruction === undefined
            ? { direct: true }
            : {}),
    });
  const searchSideless: IHingedSearch =
    prepareHingedArmArticulation({
      ...tie,
      // With no hint side, reference or obstruction, every actual term is
      // non-negative in the original arithmetic: ROM excess, rotation angle
      // and squared clinical effort. An exact-zero original first candidate
      // cannot be improved, including by the later local refinements.
      ...(strain === undefined &&
      obstruction === undefined &&
      referencePose === undefined
        ? { minimum: { overshoot: 0, deviation: 0 } }
        : {}),
    });

  // A requested rotation on a limb without distal twist, with a hint side:
  // the closed roots of its end joint answer in one pass wherever their order
  // is certain (`prepareFitHingedClosedRoots`); the search answers the rest.
  const closedRoots:
    | ((
        request: IFitHingedClosedRootsRequest,
      ) => IFitHingedClosedRootsSolved | null)
    | null =
    rotation !== undefined && strain === undefined && !distal
      ? prepareFitHingedClosedRoots({ prepared, end })
      : null;
  return ({
    target,
    near,
    incumbent,
  }: AutoMovieEngineMotionKinematics.IHingedChainGoal): IAutoMovieSolvedChainPlant | null => {
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      root,
    );
    if (AutoMovieEngineVector3.length(reach) < 1e-9) return null;
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(reach);
    const hint: IAutoMovieVector3 = across(axis, hintPoint);
    const side: IAutoMovieVector3 | null =
      AutoMovieEngineVector3.length(hint) < 1e-9
        ? null
        : AutoMovieEngineVector3.normalize(hint);
    rig.referenceWeight();
    const goal: IAutoMovieHingedArmSwivel.IPreparedTarget = geometry.target(
      target,
      range ?? undefined,
    );
    function measure(
      upper: IAutoMovieQuaternion,
      lower: IAutoMovieQuaternion,
      above?: IAutoMovieQuaternion,
    ): number {
      return turn!(upper, lower, above, near);
    }
    const sidePeak: ((posed: IHingedPoser) => number | null) | null =
      side === null ? null : prepareSidePeak(axis, side);
    let start: IHingedStart | null = null;
    function search(
      trusting: boolean,
    ): IAutoMovieHingedArticulation | null {
      return (side === null ? searchSideless : searchSided)({
        prepared: goal,
        // A fit of a nearby target continued from its seed refines that seed
        // alone (`IAutoMovieSwivelNear`), from its seed continued along time
        // (`continuedStart`): kept inside the root's feasible interval and the
        // arc the requested rotation is admitted in, never jumping to another.
        ...(near === undefined
          ? {}
          : {
              near,
              nearest: (
                posed: IHingedPoser,
                swivel: number,
              ): number | null => {
                start = continuedStart(near, posed, swivel);
                return start.swivel;
              },
            }),
        // A swept fit's seed only starts the bounded sweep's stop
        // (`IAutoMovieFitChainToTargetProps.incumbent`).
        ...(near !== undefined || incumbent === undefined
          ? {}
          : { incumbent }),
        // Under the continuous cost every term of the deviation is
        // non-negative, so twice the hint-side term is a lower bound of it; the
        // mid joint circles the root-to-target axis as the swivel turns, so
        // that term is a sinusoid of the swivel, bounded over an interval in
        // closed form (`hingedChainSide.prepareBound`), and the sweep scores
        // only the swivels the bound leaves open (`hingedSwivelBounded`). A
        // requested rotation on a limb whose mid segment twists distally adds
        // the least the end joint must miss it by
        // (`prepareDistalEndSwivelMiss`): where no swivel lets the wrist take
        // the rotation, the fit is a minimisation of that miss, and the bound
        // leaves only the swivels near its minimum to score. Under task
        // priority (a strain) the first key is that rotation error alone, so
        // the miss alone bounds it and the hint's side plays no part: the
        // swivels whose miss lies in a later bucket of the tie than a legal
        // candidate's error are never scored, and the strain is read only
        // among the rest.
        ...((strain === undefined && side !== null) || missed || anchored
          ? { bound: prepareBound(axis, side) }
          : {}),
        // The closed-form start of the local search (`hingedSwivelPole`):
        // without a requested rotation, the side sinusoid's peak, the pole of
        // two-bone IK, which is the whole score's minimiser when no reference
        // or obstruction is asked (`direct`, the clinical effort's 1e-9
        // tie-break aside); with one on a limb whose mid joint takes no distal
        // twist, the swivel that needs the least end-joint articulation
        // (`prepareHingedRotationStart`), accepted only when the rotation is
        // then met. Either way the sweep decides what the local result leaves
        // unmet. A bend that is the place a completed elbow search chose
        // (`IAutoMovieFitChainToTargetProps.placed`) starts the local search at
        // its pole and is answered there when legal, whether or not the
        // rotation is met: the place was searched once, by that search. Where
        // it is not legal, the legal swivel nearest it answers, and a continued
        // fit follows it from its seed
        // (`IAutoMovieEngineKinematicsHingedArmArticulationFixed.placed`).
        ...(strain !== undefined
          ? {}
          : source.placed === true && sidePeak !== null
            ? { pole: sidePeak }
            : rotationStart === null
              ? sidePeak === null
                ? {}
                : { pole: sidePeak }
              : {
                  pole: rotationStart,
                  met: (
                    upper: IAutoMovieQuaternion,
                    lower: IAutoMovieQuaternion,
                  ): boolean =>
                    measure(upper, lower) <= AutoMovieEngineRomTolerance,
                  ...(missed ? { unmet } : {}),
                  // An end joint with one immobile axis (an ankle) takes the
                  // rotation only where the rotation demanded of it reads that
                  // axis neutral: at most two swivels a branch, in closed form
                  // (`prepareImmobileAxisSwivels`). A distal twist carries part
                  // of the demand in the mid segment instead, so it keeps the
                  // search.
                  closed: distal
                    ? prepareClosedDistal(sidePeak, rotationStart)
                    : immobileRoots,
                }),
        excluded,
        ...(least === null ? {} : { least }),
        ...(trusting ? { certify: showing } : {}),
        score: (
          upper: IAutoMovieQuaternion,
          lower: IAutoMovieQuaternion,
          swivel: number,
          certified: ((swivel: number) => boolean) | undefined,
        ): IFitHingedChainCandidateScoreResult => {
          const {
            mid,
            above,
            lowerWorld,
            effort,
            overshoot,
            turned,
            midTurn,
          }: IHingedReading = reading(upper, lower, side !== null, false);
          if (strain !== undefined)
            return {
              overshoot,
              deviation: 0,
              ...(turn === null
                ? {}
                : {
                    exact: (): number =>
                      certified?.(swivel) === true
                        ? 0
                        : measure(upper, lower, above),
                  }),
              // A reference pose keeps its side through a stroke, so its turn
              // decides before the strain; without one the strain decides.
              tiebreak: (): number =>
                referencePose === undefined
                  ? strain(
                      upper,
                      lower,
                      lowerWorld ??
                        AutoMovieEngineQuaternion.multiply(above!, lower),
                    )
                  : anchor * (apart(upper, upperReference) + midTurn),
            };
          const away: number =
            side === null ? 0 : awayFrom(axis, side, mid!);

          // The effector's error is the costly term and is never negative, so
          // the sum without it, added in the same order, is a lower bound of
          // the tie-break (rounding is monotone), and the error is computed
          // only for a comparison the bound cannot decide.
          if (turn === null)
            return {
              overshoot,
              deviation: 0 + 2 * away + turned + 1e-9 * effort,
            };
          return {
            overshoot,
            deviation: 0 + 2 * away + turned + 1e-9 * effort,
            exact: (): number =>
              measure(upper, lower, above) +
              2 * away +
              turned +
              1e-9 * effort,
          };
        },
      });
    }
    if (closedRoots !== null && side !== null) {
      const rooted: IFitHingedClosedRootsSolved | null = closedRoots({
        geometry: goal,
        near,
        rotation: rotation!,
        score: (
          upper: IAutoMovieQuaternion,
          lower: IAutoMovieQuaternion,
        ): IFitHingedClosedRootsScore | null => {
          const read: IHingedReading | null = reading(
            upper,
            lower,
            true,
            true,
            true,
          );
          if (read === null) return null;
          const away: number = awayFrom(axis, side, read.mid!);
          return {
            joint: read.joint!,
            above: read.above!,
            overshoot: read.overshoot,
            deviation: 0 + 2 * away + read.turned + 1e-9 * read.effort,
          };
        },
        error: measure,
      });
      if (rooted !== null)
        return {
          hinge: prepared.hinge,
          upper: rooted.joint,
          lower: midOf(rooted.lower).joint,
          shortfall: rooted.shortfall,
          seed: { swivel: rooted.swivel, branch: rooted.branch },
        };
    }
    const trusted: IAutoMovieHingedArticulation | null = search(certifying);
    const solved: IAutoMovieHingedArticulation | null =
      trusted !== null &&
      certifying &&
      rank(measure(trusted.upper, trusted.lower)) !== rank(trusted.deviation)
        ? search(false)
        : trusted;
    if (solved === null) return null;

    // The answer's branch at its swivel: the feasible arc holding it and the
    // arc its requested rotation is admitted in, which the seed carries for
    // the fit continuing it.
    const posed: IHingedPoser = goal.pose(
      goal.branches()![solved.branch]!.theta,
    );
    const arcs: IAutoMovieSwivelArcs.IArc[] | "all" = feasibleOf(posed);
    const feasibleArc: IAutoMovieSwivelArcs.IArc | null =
      arcs === "all"
        ? null
        : AutoMovieEngineSwivelArcs.prepareHolding(arcs)(solved.swivel);
    const admittedArc: IAutoMovieSwivelArcs.IArc | null =
      rotation === undefined || !distal
        ? null
        : admittedAt(posed, solved.swivel);
    const { vanished, unreached }: IHingedStart =
      start ?? startAt(solved.swivel);
    return {
      hinge: prepared.hinge,
      upper: decomposed(solved.upper).joint,
      lower: midOf(solved.lower).joint,
      shortfall: solved.shortfall,
      seed: {
        swivel: solved.swivel,
        branch: solved.branch,
        ...(admittedArc === null ? {} : { admitted: admittedArc }),
        ...(feasibleArc === null ? {} : { feasible: feasibleArc }),
        ...(vanished ? { vanished: true } : {}),
        ...(unreached ? { unreached: true } : {}),
      },
      ...(strain === undefined
        ? {}
        : {
            value: {
              overshoot: solved.overshoot,
              error: certifying
                ? measure(solved.upper, solved.lower)
                : solved.deviation,
              strain: solved.second ?? 0,
            },
          }),
    };
  };
}
