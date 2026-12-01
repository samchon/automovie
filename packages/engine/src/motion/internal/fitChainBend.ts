import type {
  AutoMovieClinicalAxis,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSeededChainFit,
  IAutoMovieSolvePreparedChainPlantProps,
  IAutoMovieSolvedChainPlant,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKinematicsChains } from "../../kinematics/AutoMovieEngineKinematicsChains";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePlantResidualEpsilon } from "../AutoMovieEnginePlantResidualEpsilon";
import {
  type IFitHingedChainBendResult,
  fitHingedChainBend,
} from "./fitHingedChainBend";
import type { prepareChainFit } from "./prepareChainFit";
import { resolvePreparedChainLower } from "./resolvePreparedChainLower";
import { AutoMovieEngineMotionPlanting } from "../AutoMovieEngineMotionPlanting";

/*
 * The bend-plane fit of `fitSeededChainToTarget`, before its effector is
 * oriented, with the seed of its hinged candidate when that candidate is the
 * answer: the hinged swivel candidate first when the mid joint is a hinge, then
 * the bend hint's plane, then the 32-plane sweep and its local halvings,
 * candidates ranked by their clamped residual's bucket
 * (`AutoMovieEnginePlantResidualEpsilon`), then their turn from the reference pose, then the
 * exact residual.
 * Parameter props: The current model-metre target with this workspace's unchanged
 * source fields; its point stays unchanged through this synchronous search.
 * Parameter workspace: The matching unchanged source request and its scoped
 * invariant data.
 * Returns: The fitted pose and its hinged seed; failed preparation or analytic
 * admission keeps the source pose with no seed.
 */
export function fitChainBend(
  props: IAutoMovieFitChainToTargetProps,
  workspace: prepareChainFit.IWorkspace,
): IAutoMovieSeededChainFit {
  const preparation: prepareChainFit.IWorkspace["prepared"] =
    workspace.prepared;
  if (preparation === null) return { pose: props.pose, seed: null };
  // A hoisted function declaration does not see the narrowing above.
  const prepared: NonNullable<prepareChainFit.IWorkspace["prepared"]> =
    preparation;
  const solveProps: IAutoMovieSolvePreparedChainPlantProps = {
    prepared,
    target: props.target,
    jointAxes: props.jointAxes,
    restFrames: props.restFrames,
    bendNormal: undefined,
  };
    // The analytic solve has an answer exactly where the source's triangle and
  // this target admit one (`twoBoneChainArticulation`: neither segment and
  // not the reach shorter than 1e-6), whatever the bend plane; a chain
  // without one keeps its pose. The pole candidate itself is solved below,
  // only when the hinged candidate is not the answer.
  const source: AutoMovieEngineKinematicsChains.ITwoBonePrepared | null =
    workspace.articulation();
  const reach: AutoMovieEngineKinematicsChains.ITwoBonePreparedTarget | null =
    source === null ? null : source.target(props.target);
  if (reach === null) return { pose: props.pose, seed: null };
  const targetPreparation: AutoMovieEngineKinematicsChains.ITwoBonePreparedTarget =
    reach;
  function solve(
    bendNormal?: IAutoMovieVector3,
  ): IAutoMovieSolvedChainPlant | null {

    solveProps.bendNormal = bendNormal;
    return AutoMovieEngineMotionPlanting.solvePreparedChainPlant(
      solveProps,
      workspace.rig,
      targetPreparation,
    );
  }

  const authored: IAutoMovieVector3 = workspace.authored();

  // The chain's two joints are read on the same clinical bases and frames by
  // every candidate of this target, and compared with the same reference.
  const composeUpper: IComposeJoint =
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      workspace.rig.jointBasis(props.chain.upper, "jointToQuaternion axes"),
      props.restFrames?.[props.chain.upper],
    );
  const composeLower: IComposeJoint =
    AutoMovieEngineKinematicsJointRotation.prepareJointToQuaternionOnBasis(
      workspace.rig.jointBasis(props.chain.lower, "jointToQuaternion axes"),
      props.restFrames?.[props.chain.lower],
    );
  const referenceUpper: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.normalize(
      composeUpper(workspace.referenceJoints.upper),
    );
  const referenceLower: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.normalize(
      composeLower(workspace.referenceJoints.lower),
    );
  const authoredContinuity: number =
    props.referencePose === undefined
      ? 0
      : turn(
          composeUpper(workspace.authoredJoints.upper),
          referenceUpper,
        ) +
        turn(composeLower(workspace.authoredJoints.lower), referenceLower);
  let best: IPlantCandidate = {
    kind: "source",
    residual: AutoMovieEngineVector3.distance(authored, props.target),
    continuity: (): number => authoredContinuity,
  };

  function consider(
    solved: IAutoMovieSolvedChainPlant,
  ): IPlantCandidateScore {
    const upper: IAutoMovieJointPose = workspace.clamp(solved.upper);
    const lower: IAutoMovieJointPose = workspace.clamp(solved.lower);

    const upperRotation: IAutoMovieQuaternion = composeUpper(upper);

    const lowerRotation: IAutoMovieQuaternion = composeLower(lower);
    const candidateResidual: number = AutoMovieEngineVector3.distance(
      AutoMovieEngineMotionPlanting.resolvePreparedChainEffector(
        {
          prepared,
          upper,
          lower,
          jointAxes: props.jointAxes,
          restFrames: props.restFrames,
        },
        resolvePreparedChainLower.fromRotations(
          prepared,
          upperRotation,
          lowerRotation,
        ),
      ),
      props.target,
    );
    function continuity(): number {
      return (
        turn(upperRotation, referenceUpper) + turn(lowerRotation, referenceLower)
      );
    }
    const score: IPlantCandidateScore = {
      residual: candidateResidual,
      continuity,
    };
    if (comparePlantCandidate(score, best) < 0)
      best = {
        kind: "fitted",
        upper,
        lower,
        residual: candidateResidual,
        continuity,
      };
    return score;
  }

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
  const hinged: IFitHingedChainBendResult | null = fitHingedChainBend(
    props,
    workspace,
  );
  if (hinged !== null) {
    if (hinged.fitted !== null) return hinged.fitted;
    consider(hinged.candidate);
  }

  // A bend hint picks the bend plane as a pole vector does in two-bone IK, the
  // swivel about the root-to-target axis (Tolani, Goswami and Badler 2000,
  // Graphical Models 62(5):353): the mid joint is displaced toward the hint's
  // component across the root-to-target axis. Without a hint, the analytic
  // default bends toward world-down and the search below takes over.
  const pole: IAutoMovieSolvedChainPlant = solve(
    props.bend === undefined
      ? undefined
      : hintNormal(prepared.upper.worldPosition, props.target, props.bend),
  )!;
  consider(pole);
  if (canFinish(props, best))
    return { pose: plantPose(props, workspace, best), seed: null };

  const upper: IAutoMovieResolvedBone = prepared.upper;
  const reachAxis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(props.target, upper.worldPosition),
  );
  let primary: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    pole.hinge,
    AutoMovieEngineVector3.scale(
      reachAxis,
      AutoMovieEngineVector3.dot(pole.hinge, reachAxis),
    ),
  );
  if (AutoMovieEngineVector3.length(primary) < 1e-6)
    primary = AutoMovieEngineVector3.cross(reachAxis, { x: 0, y: -1, z: 0 });
  if (AutoMovieEngineVector3.length(primary) < 1e-6)
    primary = AutoMovieEngineVector3.cross(reachAxis, { x: 0, y: 0, z: 1 });
  primary = AutoMovieEngineVector3.normalize(primary);
  const secondary: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(reachAxis, primary),
  );
  function normalAt(angle: number): IAutoMovieVector3 {
    const cosine: number = Math.cos(angle);
    const sine: number = Math.sin(angle);
    return {
      x: primary.x * cosine + secondary.x * sine,
      y: primary.y * cosine + secondary.y * sine,
      z: primary.z * cosine + secondary.z * sine,
    };
  }

  if (props.referencePose !== undefined) {
    const referenceMid: IAutoMovieResolvedBone = workspace.referenceLower();
    const referenceNormal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      reachAxis,
      AutoMovieEngineVector3.subtract(
        referenceMid.worldPosition,
        upper.worldPosition,
      ),
    );
    if (AutoMovieEngineVector3.length(referenceNormal) >= 1e-6) {
      consider(solve(AutoMovieEngineVector3.normalize(referenceNormal))!);
      if (canFinish(props, best))
        return { pose: plantPose(props, workspace, best), seed: null };
    }
  }

  const segments: number = 32;
  const sweep: IPlantBendCandidate[] = [];
  for (let index: number = 0; index < segments; ++index) {
    const angle: number = (2 * Math.PI * index) / segments;
    sweep.push({ angle, ...consider(solve(normalAt(angle))!) });
    if (canFinish(props, best))
      return { pose: plantPose(props, workspace, best), seed: null };
  }
  const minima: IPlantBendCandidate[] = sweep.filter(
    (entry: IPlantBendCandidate, index: number): boolean => {
      const previous: IPlantBendCandidate =
        sweep[(index + segments - 1) % segments]!;
      const next: IPlantBendCandidate = sweep[(index + 1) % segments]!;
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
    let step: number = (2 * Math.PI) / segments;
    for (let iteration: number = 0; iteration < 10; ++iteration) {
      step /= 2;

      // Both probes belong to this iteration's old center, even when the
      // first probe replaces it before the second is evaluated.
      const left: number = center.angle - step;
      const right: number = center.angle + step;
      for (let probe: number = 0; probe < 2; ++probe) {
        const angle: number = probe === 0 ? left : right;
        const candidate: IPlantBendCandidate = {
          angle,
          ...consider(solve(normalAt(angle))!),
        };
        if (comparePlantCandidate(candidate, center) < 0) center = candidate;
        if (canFinish(props, best))
          return { pose: plantPose(props, workspace, best), seed: null };
      }
    }
  }
  return { pose: plantPose(props, workspace, best), seed: null };
}

/*
 * Existing squared-radian equality threshold for stopping an exact-pin search.
 */
const PLANT_CONTINUITY_EPSILON: number = 1e-12;

/*
 * The original exact-pin stopping rule, evaluated from the current best after
 * each candidate.
 */
function canFinish(
  props: IAutoMovieFitChainToTargetProps,
  best: IPlantCandidateScore,
): boolean {
  return (
    plantResidualBucket(best.residual) === 0 &&
    (props.referencePose === undefined ||
      best.continuity() <= PLANT_CONTINUITY_EPSILON)
  );
}

/*
 * Residual and continuity keys under the solver's existing lexicographic order.
 */
interface IPlantCandidateScore {
  /*
   * Actual target distance after rig-ROM clamping, model metres.
   */
  residual: number;

  /*
   * Lazy actual squared-radian turn; only an equal residual bucket can rank by
   * it.
   */
  continuity(): number;
}

/*
 * Best actual source or clamped joint pair, without copying unused intermediate
 * pose arrays.
 */
type IPlantCandidate = IPlantSourceCandidate | IPlantFittedCandidate;

/*
 * The source pair itself.
 */
interface IPlantSourceCandidate extends IPlantCandidateScore {
  kind: "source";
}

/*
 * A clamped joint pair.
 */
interface IPlantFittedCandidate extends IPlantCandidateScore {
  kind: "fitted";
  upper: IAutoMovieJointPose;
  lower: IAutoMovieJointPose;
}

/*
 * Only the final selected clamped pair needs the source's ordered
 * unrelated-joint prefix.
 */
function plantPose(
  props: IAutoMovieFitChainToTargetProps,
  workspace: prepareChainFit.IWorkspace,
  candidate: IPlantCandidate,
): IAutoMoviePose {
  return candidate.kind === "source"
    ? props.pose
    : workspace.pose(candidate.upper, candidate.lower);
}

/*
 * Bend-plane parameter beside the contact/continuity scores it produced.
 */
interface IPlantBendCandidate extends IPlantCandidateScore {
  /*
   * Bend-plane angle around the current reach axis, radians.
   */
  angle: number;
}

/*
 * Squared-radian turn from a raw candidate rotation to the normalized
 * reference.
 */
function turn(
  rotation: IAutoMovieQuaternion,
  reference: IAutoMovieQuaternion,
): number {
  const angle: number = AutoMovieEngineQuaternion.angle(
    AutoMovieEngineQuaternion.normalize(rotation),
    reference,
  );
  return angle * angle;
}

/*
 * Compose a joint's clinical angles on its prepared basis and rest frame.
 */
type IComposeJoint = (
  joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
) => IAutoMovieQuaternion;

/*
 * Place actual model-metre residual in the existing pin-accuracy bucket.
 */
function plantResidualBucket(residual: number): number {
  return Math.floor(residual / AutoMovieEnginePlantResidualEpsilon);
}

/*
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

/*
 * The bend-plane normal that displaces the mid joint toward a hint: the hint's
 * component across the root-to-target axis, crossed as the analytic default
 * crosses world-down (`axis x pole`). A hint on the axis gives no plane, so the
 * default is used.
 * Parameter root: The chain root, model metres.
 * Parameter target: The effector target, model metres.
 * Parameter bend: The hint, model metres.
 * Returns: The unit normal, or undefined when the hint lies on the axis.
 */
function hintNormal(
  root: IAutoMovieVector3,
  target: IAutoMovieVector3,
  bend: IAutoMovieVector3,
): IAutoMovieVector3 | undefined {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(target, root);
  if (AutoMovieEngineVector3.length(axis) < 1e-9) return undefined;
  const unitAxis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(bend, root);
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
}
