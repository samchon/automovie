import type {
  IAutoMovieChainBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSeededChainFit,
  IAutoMovieSolvedChainPlant,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineKinematicsChains } from "../../kinematics/AutoMovieEngineKinematicsChains";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionPlanting } from "../../motion/AutoMovieEngineMotionPlanting";
import { AutoMovieEnginePlantResidualEpsilon } from "../../motion/AutoMovieEnginePlantResidualEpsilon";
import { prepareFitHingedChainBend } from "../hinged-arm-fit/prepareFitHingedChainBend";
import type { IWorkspace as IPrepareChainFitWorkspace } from "./prepare-chain-fit/IWorkspace";
import { prepareFromRotations } from "./resolve-prepared-chain-lower/prepareFromRotations";
import type { IFitHingedChainBendResult as IPrepareFitHingedChainBendFitHingedChainBendResult } from "../hinged-arm-fit/prepare-fit-hinged-chain-bend/IFitHingedChainBendResult";

/**
 * A reader of the bend-plane fit of `fitSeededChainToTarget`, before its effector is
 * oriented, with the seed of its hinged candidate when that candidate is the
 * answer: the hinged swivel candidate first when the mid joint is a hinge, then
 * the bend hint's plane, then the 32-plane sweep and its local halvings,
 * candidates ranked by their clamped residual's bucket
 * (`AutoMovieEnginePlantResidualEpsilon`), then their turn from the reference pose, then the
 * exact residual.
 * Parameter workspace: The unchanged source request and its scoped invariant data.
 * Returns: A reader of the fitted pose and its hinged seed, by the current
 * model-metre target with this workspace's unchanged source fields, whose point
 * stays unchanged through this synchronous search; failed preparation or
 * analytic admission keeps the source pose with no seed.
 */
export function prepareFitChainBend(
  workspace: IPrepareChainFitWorkspace,
): (props: IAutoMovieFitChainToTargetProps) => IAutoMovieSeededChainFit {
  const { prepared, props: source, articulation }: IPrepareChainFitWorkspace =
    workspace;
  if (prepared === null || articulation === null)
    return (
      props: IAutoMovieFitChainToTargetProps,
    ): IAutoMovieSeededChainFit => ({ pose: props.pose, seed: null });

  // The chain's two joints are read on the same clinical bases and frames by
  // every candidate of every target, and compared with the same reference.
  const composeUpper: AutoMovieEngineKinematicsJointRotation.IComposer =
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      workspace.rig.jointBasis(source.chain.upper, "jointToQuaternion axes"),
      source.restFrames?.[source.chain.upper],
    );
  const composeLower: AutoMovieEngineKinematicsJointRotation.IComposer =
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      workspace.rig.jointBasis(source.chain.lower, "jointToQuaternion axes"),
      source.restFrames?.[source.chain.lower],
    );
  const turnUpper: (rotation: IAutoMovieQuaternion) => number = prepareTurn(
    AutoMovieEngineQuaternion.normalize(
      composeUpper(workspace.referenceJoints.upper),
    ),
  );
  const turnLower: (rotation: IAutoMovieQuaternion) => number = prepareTurn(
    AutoMovieEngineQuaternion.normalize(
      composeLower(workspace.referenceJoints.lower),
    ),
  );
  const authoredContinuity: number =
    source.referencePose === undefined
      ? 0
      : turnUpper(composeUpper(workspace.authoredJoints.upper)) +
        turnLower(composeLower(workspace.authoredJoints.lower));
  const fromRotations: (
    upper: IAutoMovieQuaternion,
    lower: IAutoMovieQuaternion,
  ) => IAutoMovieChainBone =
    prepareFromRotations(prepared);
  const effectorOf: (lower: IAutoMovieChainBone) => IAutoMovieVector3 =
    AutoMovieEngineMotionPlanting.prepareResolvePreparedChainEffector(prepared);
  const plant: ReturnType<
    typeof AutoMovieEngineMotionPlanting.prepareSolvePreparedChainPlant
  > = AutoMovieEngineMotionPlanting.prepareSolvePreparedChainPlant(
    {
      prepared,
      jointAxes: source.jointAxes,
      restFrames: source.restFrames,
    },
    workspace.rig,
  );
  const hingedFit: (
    props: IAutoMovieFitChainToTargetProps,
  ) => IPrepareFitHingedChainBendFitHingedChainBendResult | null = prepareFitHingedChainBend(
    workspace,
  );
  const hintNormal: (
    target: IAutoMovieVector3,
  ) => IAutoMovieVector3 | undefined =
    source.bend === undefined
      ? (): undefined => undefined
      : prepareHintNormal(prepared.upper.worldPosition, source.bend);
  const canFinish: (best: IPlantCandidateScore) => boolean = prepareCanFinish(
    source.referencePose !== undefined,
  );
  const prepareRank = (
    target: IAutoMovieVector3,
  ): ((solved: IAutoMovieSolvedChainPlant) => IPlantFittedCandidate) =>
    (solved: IAutoMovieSolvedChainPlant): IPlantFittedCandidate => {
      const upper: IAutoMovieJointPose = workspace.clampUpper(solved.upper);
      const lower: IAutoMovieJointPose = workspace.clampLower(solved.lower);
      const upperRotation: IAutoMovieQuaternion = composeUpper(upper);
      const lowerRotation: IAutoMovieQuaternion = composeLower(lower);
      return {
        kind: "fitted",
        upper,
        lower,
        residual: AutoMovieEngineVector3.distance(
          effectorOf(fromRotations(upperRotation, lowerRotation)),
          target,
        ),
        continuity: (): number =>
          turnUpper(upperRotation) + turnLower(lowerRotation),
      };
    };
  return (props: IAutoMovieFitChainToTargetProps): IAutoMovieSeededChainFit => {
    // The analytic solve has an answer exactly where the source's triangle and
    // this target admit one (`twoBoneChainArticulation`: neither segment and
    // not the reach shorter than 1e-6), whatever the bend plane; a chain
    // without one keeps its pose. The pole candidate itself is solved below,
    // only when the hinged candidate is not the answer.
    const { target }: IAutoMovieFitChainToTargetProps = props;
    const reach: AutoMovieEngineKinematicsChains.ITwoBonePreparedTarget | null =
      articulation.target(target);
    if (reach === null) return { pose: props.pose, seed: null };
    const solve = (
      bendNormal?: IAutoMovieVector3,
    ): IAutoMovieSolvedChainPlant | null => plant(reach, bendNormal);
    const rank: (solved: IAutoMovieSolvedChainPlant) => IPlantFittedCandidate =
      prepareRank(target);
    const finish = (candidate: IPlantCandidate): IAutoMovieSeededChainFit => ({
      pose: plantPose(props, workspace, candidate),
      seed: null,
    });
    const authored: IAutoMovieVector3 = workspace.authored();
    let best: IPlantCandidate = {
      kind: "source",
      residual: AutoMovieEngineVector3.distance(authored, target),
      continuity: (): number => authoredContinuity,
    };

    // A hinged mid joint (an elbow or a knee, whose abduction is immobile) can
    // bend only about its own flexion axis, while the free-swing candidates
    // turn it about the bend-plane normal and leave an abduction the ROM clamp
    // then removes, moving the effector. The swivel parameterisation (Tolani,
    // Goswami and Badler 2000) fixes the hinge angle from the span and spends
    // the remaining swivel about the root-to-effector axis on the rig's range
    // of motion; `hingedArmArticulation` sweeps it and keeps the candidate with
    // the least ROM overshoot, then the one nearest the bend hint. With a
    // requested effector rotation the swivel also decides whether that rotation
    // is reachable, since the end joint cannot twist about its own length (a
    // wrist turns only with the forearm's distal twist, an ankle only with the
    // whole leg's swivel, the hip's rotation): Tolani's analysis chooses the
    // swivel inside the end joint's limits too, so that candidate leads.
    // A hinged chain takes the swivel candidate whenever it reaches, so the
    // choice never alternates between two methods from frame to frame; the
    // hint plane and the sweep remain for a chain the swivel cannot solve.
    const hinged: IPrepareFitHingedChainBendFitHingedChainBendResult | null = hingedFit(
      props,
    );
    if (hinged !== null) {
      if (hinged.fitted !== null) return hinged.fitted;
      best = betterPlant(best, rank(hinged.candidate));
    }

    // A bend hint picks the bend plane as a pole vector does in two-bone IK, the
    // swivel about the root-to-target axis (Tolani, Goswami and Badler 2000,
    // Graphical Models 62(5):353): the mid joint is displaced toward the hint's
    // component across the root-to-target axis. Without a hint, the analytic
    // default bends toward world-down and the search below takes over.
    const pole: IAutoMovieSolvedChainPlant = solve(hintNormal(target))!;
    best = betterPlant(best, rank(pole));
    if (canFinish(best)) return finish(best);

    const upper: IAutoMovieResolvedBone = prepared.upper;
    const reachAxis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(target, upper.worldPosition),
    );
    const normalAt: (cosine: number, sine: number) => IAutoMovieVector3 =
      prepareNormal(reachAxis, pole.hinge);

    if (source.referencePose !== undefined) {
      const referenceMid: IAutoMovieResolvedBone = workspace.referenceLower();
      const referenceNormal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        reachAxis,
        AutoMovieEngineVector3.subtract(
          referenceMid.worldPosition,
          upper.worldPosition,
        ),
      );
      if (AutoMovieEngineVector3.length(referenceNormal) >= 1e-6) {
        best = betterPlant(
          best,
          rank(solve(AutoMovieEngineVector3.normalize(referenceNormal))!),
        );
        if (canFinish(best)) return finish(best);
      }
    }

    const sweep: IPlantBendCandidate[] = [];
    for (const { angle, cosine, sine } of SWEEP) {
      const candidate: IPlantBendCandidate = {
        angle,
        ...rank(solve(normalAt(cosine, sine))!),
      };
      sweep.push(candidate);
      best = betterPlant(best, candidate);
      if (canFinish(best)) return finish(best);
    }
    const minima: IPlantBendCandidate[] = sweep.filter(
      (entry: IPlantBendCandidate, index: number): boolean => {
        const previous: IPlantBendCandidate =
          sweep[(index + SEGMENTS - 1) % SEGMENTS]!;
        const next: IPlantBendCandidate = sweep[(index + 1) % SEGMENTS]!;
        const previousOrder: number = comparePlantCandidate(entry, previous);
        const nextOrder: number = comparePlantCandidate(entry, next);
        return (
          previousOrder <= 0 &&
          nextOrder <= 0 &&
          (previousOrder < 0 || nextOrder < 0)
        );
      },
    );
    for (const minimum of minima) {
      let center: IPlantBendCandidate = minimum;
      let step: number = (2 * Math.PI) / SEGMENTS;
      for (let iteration: number = 0; iteration < 10; ++iteration) {
        step /= 2;

        // Both probes belong to this iteration's old center, even when the
        // first probe replaces it before the second is evaluated.
        for (const angle of [center.angle - step, center.angle + step]) {
          const candidate: IPlantBendCandidate = {
            angle,
            ...rank(solve(normalAt(Math.cos(angle), Math.sin(angle)))!),
          };
          best = betterPlant(best, candidate);
          if (comparePlantCandidate(candidate, center) < 0) center = candidate;
          if (canFinish(best)) return finish(best);
        }
      }
    }
    return finish(best);
  };
}

/**
 * The planes of the sweep.
 */
const SEGMENTS: number = 32;

/**
 * Each plane's angle around the reach axis, radians.
 */
const SWEEP: readonly ISweepPlane[] = Array.from(
  { length: SEGMENTS },
  (_: unknown, index: number): ISweepPlane => {
    const angle: number = (2 * Math.PI * index) / SEGMENTS;
    return { angle, cosine: Math.cos(angle), sine: Math.sin(angle) };
  },
);

interface ISweepPlane {
  angle: number;
  cosine: number;
  sine: number;
}

/**
 * A reader of the bend-plane normal around the reach axis, by the angle's cosine
 * and sine.
 */
function prepareNormal(
  reachAxis: IAutoMovieVector3,
  hinge: IAutoMovieVector3,
): (cosine: number, sine: number) => IAutoMovieVector3 {
  let primary: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    hinge,
    AutoMovieEngineVector3.scale(
      reachAxis,
      AutoMovieEngineVector3.dot(hinge, reachAxis),
    ),
  );
  if (AutoMovieEngineVector3.length(primary) < 1e-6)
    primary = AutoMovieEngineVector3.cross(reachAxis, { x: 0, y: -1, z: 0 });
  if (AutoMovieEngineVector3.length(primary) < 1e-6)
    primary = AutoMovieEngineVector3.cross(reachAxis, { x: 0, y: 0, z: 1 });
  const first: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(primary);
  const second: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(reachAxis, first),
  );
  return (cosine: number, sine: number): IAutoMovieVector3 => ({
    x: first.x * cosine + second.x * sine,
    y: first.y * cosine + second.y * sine,
    z: first.z * cosine + second.z * sine,
  });
}

/**
 * Existing squared-radian equality threshold for stopping an exact-pin search.
 */
const PLANT_CONTINUITY_EPSILON: number = 1e-12;

/**
 * A reader of the original exact-pin stopping rule, evaluated from the current
 * best after each candidate.
 */
function prepareCanFinish(
  continued: boolean,
): (best: IPlantCandidateScore) => boolean {
  return continued
    ? (best: IPlantCandidateScore): boolean =>
        plantResidualBucket(best.residual) === 0 &&
        best.continuity() <= PLANT_CONTINUITY_EPSILON
    : (best: IPlantCandidateScore): boolean =>
        plantResidualBucket(best.residual) === 0;
}

/**
 * The candidate where it ranks before the best so far, else the best so far.
 */
function betterPlant(
  best: IPlantCandidate,
  candidate: IPlantFittedCandidate,
): IPlantCandidate {
  return comparePlantCandidate(candidate, best) < 0 ? candidate : best;
}

/**
 * Residual and continuity keys under the solver's existing lexicographic order.
 */
interface IPlantCandidateScore {
  /**
   * Actual target distance after rig-ROM clamping, model metres.
   */
  residual: number;

  /**
   * Lazy actual squared-radian turn; only an equal residual bucket can rank by
   * it.
   */
  continuity(): number;
}

/**
 * Best actual source or clamped joint pair, without copying unused intermediate
 * pose arrays.
 */
type IPlantCandidate = IPlantSourceCandidate | IPlantFittedCandidate;

/**
 * The source pair itself.
 */
interface IPlantSourceCandidate extends IPlantCandidateScore {
  kind: "source";
}

/**
 * A clamped joint pair.
 */
interface IPlantFittedCandidate extends IPlantCandidateScore {
  kind: "fitted";
  upper: IAutoMovieJointPose;
  lower: IAutoMovieJointPose;
}

/**
 * Only the final selected clamped pair needs the source's ordered
 * unrelated-joint prefix.
 */
function plantPose(
  props: IAutoMovieFitChainToTargetProps,
  workspace: IPrepareChainFitWorkspace,
  candidate: IPlantCandidate,
): IAutoMoviePose {
  return candidate.kind === "source"
    ? props.pose
    : workspace.pose(candidate.upper, candidate.lower);
}

/**
 * Bend-plane parameter beside the contact/continuity scores it produced.
 */
interface IPlantBendCandidate extends IPlantFittedCandidate {
  /**
   * Bend-plane angle around the current reach axis, radians.
   */
  angle: number;
}

/**
 * A reader of the squared-radian turn from a raw candidate rotation to the
 * normalized reference.
 */
function prepareTurn(
  reference: IAutoMovieQuaternion,
): (rotation: IAutoMovieQuaternion) => number {
  return (rotation: IAutoMovieQuaternion): number => {
    const angle: number = AutoMovieEngineQuaternion.angle(
      AutoMovieEngineQuaternion.normalize(rotation),
      reference,
    );
    return angle * angle;
  };
}

/**
 * Place actual model-metre residual in the existing pin-accuracy bucket.
 */
function plantResidualBucket(residual: number): number {
  return Math.floor(residual / AutoMovieEnginePlantResidualEpsilon);
}

/**
 * Residual buckets are ordered first; continuity breaks equivalent pins.
 */
function comparePlantCandidate(
  left: IPlantCandidateScore,
  right: IPlantCandidateScore,
): number {
  const residualOrder: number =
    plantResidualBucket(left.residual) - plantResidualBucket(right.residual);
  if (residualOrder !== 0) return residualOrder;
  const continuityOrder: number = left.continuity() - right.continuity();
  return continuityOrder === 0
    ? left.residual - right.residual
    : continuityOrder;
}

/**
 * A reader of the bend-plane normal that displaces the mid joint toward a hint: the hint's
 * component across the root-to-target axis, crossed as the analytic default
 * crosses world-down (`axis x pole`). A hint on the axis gives no plane, so the
 * default is used.
 * Parameter root: The chain root, model metres.
 * Parameter bend: The hint, model metres.
 * Returns: A reader of the unit normal by the effector target, model metres, or
 * of undefined when the hint lies on the axis.
 */
function prepareHintNormal(
  root: IAutoMovieVector3,
  bend: IAutoMovieVector3,
): (target: IAutoMovieVector3) => IAutoMovieVector3 | undefined {
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(bend, root);
  return (target: IAutoMovieVector3): IAutoMovieVector3 | undefined => {
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      root,
    );
    if (AutoMovieEngineVector3.length(axis) < 1e-9) return undefined;
    const unitAxis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      toward,
      AutoMovieEngineVector3.scale(
        unitAxis,
        AutoMovieEngineVector3.dot(toward, unitAxis),
      ),
    );
    if (AutoMovieEngineVector3.length(across) < 1e-9) return undefined;
    return AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(
        unitAxis,
        AutoMovieEngineVector3.normalize(across),
      ),
    );
  };
}
