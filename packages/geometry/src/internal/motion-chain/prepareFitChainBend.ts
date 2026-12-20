import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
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

import type { AutoMovieGeometryKinematicsChains } from "../../motion/chain/AutoMovieGeometryKinematicsChains";

import { AutoMovieGeometryChainPlant } from "../../motion/chain/AutoMovieGeometryChainPlant";
import type { IFitHingedChainBendResult as IPrepareFitHingedChainBendFitHingedChainBendResult } from "../hinged-arm-fit/prepare-fit-hinged-chain-bend/IFitHingedChainBendResult";
import { prepareFitHingedChainBend } from "../hinged-arm-fit/prepareFitHingedChainBend";
import type { IPlantBendCandidate } from "./fit-chain-bend/IPlantBendCandidate";
import type { IPlantCandidate } from "./fit-chain-bend/IPlantCandidate";
import type { IPlantCandidateScore } from "./fit-chain-bend/IPlantCandidateScore";
import type { IPlantFittedCandidate } from "./fit-chain-bend/IPlantFittedCandidate";
import { PLANT_SWEEP } from "./fit-chain-bend/PLANT_SWEEP";
import { PLANT_SWEEP_SEGMENTS } from "./fit-chain-bend/PLANT_SWEEP_SEGMENTS";
import { betterPlant } from "./fit-chain-bend/betterPlant";
import { comparePlantCandidate } from "./fit-chain-bend/comparePlantCandidate";
import { plantPose } from "./fit-chain-bend/plantPose";
import { prepareCanFinish } from "./fit-chain-bend/prepareCanFinish";
import { prepareHintNormal } from "./fit-chain-bend/prepareHintNormal";
import { prepareSweepNormal } from "./fit-chain-bend/prepareSweepNormal";
import { prepareTurn } from "./fit-chain-bend/prepareTurn";
import type { IWorkspace as IPrepareChainFitWorkspace } from "./prepare-chain-fit/IWorkspace";
import { prepareFromRotations } from "./resolve-prepared-chain-lower/prepareFromRotations";

/**
 * A reader of the bend-plane fit of `fitSeededChainToTarget`, before its effector is
 * oriented, with the seed of its hinged candidate when that candidate is the
 * answer: the hinged swivel candidate first when the mid joint is a hinge, then
 * the bend hint's plane, then the 32-plane sweep and its local halvings,
 * candidates ranked by their clamped residual's bucket
 * (`AutoMovieGeometryPlantResidualEpsilon`), then their turn from the reference pose, then the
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
    ): IAutoMovieSeededChainFit => ({ pose: props.pose, seed: null, unseeded: "chain" });

  // The chain's two joints are read on the same clinical bases and frames by
  // every candidate of every target, and compared with the same reference.
  const composeUpper: AutoMovieGeometryKinematicsJointRotation.IComposer =
    workspace.rig.composer(
      source.chain.upper,
      source.restFrames?.[source.chain.upper],
    );
  const composeLower: AutoMovieGeometryKinematicsJointRotation.IComposer =
    workspace.rig.composer(
      source.chain.lower,
      source.restFrames?.[source.chain.lower],
    );
  const turnUpper: (rotation: IAutoMovieQuaternion) => number = prepareTurn(
    AutoMovieGeometryQuaternion.normalize(
      composeUpper(workspace.referenceJoints.upper),
    ),
  );
  const turnLower: (rotation: IAutoMovieQuaternion) => number = prepareTurn(
    AutoMovieGeometryQuaternion.normalize(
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
    AutoMovieGeometryChainPlant.prepareResolvePreparedChainEffector(prepared);
  const plant: ReturnType<
    typeof AutoMovieGeometryChainPlant.prepareSolvePreparedChainPlant
  > = AutoMovieGeometryChainPlant.prepareSolvePreparedChainPlant(
    { prepared, jointAxes: source.jointAxes, restFrames: source.restFrames },
    workspace.rig,
  );
  // An unconstrained mid joint has no hinge candidate. Every such solve
  // ranks the authored point, so let its frame read admit the source too.
  const admit: () => IAutoMovieVector3 | undefined =
    prepared.lowerDomain.constraint?.abduction === null
      ? workspace.admitSource
      : workspace.authored;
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
        residual: AutoMovieGeometryVector3.distance(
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
    const reach: AutoMovieGeometryKinematicsChains.ITwoBonePreparedTarget | null =
      articulation.target(target);
    if (reach === null)
      return { pose: props.pose, seed: null, unseeded: "target" };
    // Admission still precedes any candidate. A prepared source need not
    // materialize its effector just to discard it on an accepted hinge.
    const admitted: IAutoMovieVector3 | undefined = admit();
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
    if (hinged !== null && hinged.fitted !== null) return hinged.fitted;
    const solve = (
      bendNormal?: IAutoMovieVector3,
    ): IAutoMovieSolvedChainPlant | null => plant(reach, bendNormal);
    const rank: (solved: IAutoMovieSolvedChainPlant) => IPlantFittedCandidate =
      prepareRank(target);
    // The hinged candidate a clamp kept off its target, ranked among the
    // others; when it is the answer, the fit is that candidate and carries its
    // seed (`IAutoMovieSeededChainFit.seed`), as an admitted one does.
    let clamped: IPlantFittedCandidate | undefined;
    let clampedSeed: IAutoMovieSeededChainFit["seed"] = null;
    const finish = (candidate: IPlantCandidate): IAutoMovieSeededChainFit => {
      const pose: IAutoMoviePose = plantPose(props, workspace, candidate);
      if (candidate === clamped && clampedSeed !== null)
        return { pose, seed: clampedSeed };
      return {
        pose,
        seed: null,
        unseeded: clampedSeed === null ? "hinge" : "alternative",
      };
    };
    const authored: IAutoMovieVector3 = admitted ?? workspace.authored();
    let best: IPlantCandidate = {
      kind: "source",
      residual: AutoMovieGeometryVector3.distance(authored, target),
      continuity: (): number => authoredContinuity,
    };

    if (hinged !== null) {
      clamped = rank(hinged.candidate);
      clampedSeed = hinged.candidate.seed ?? null;
      best = betterPlant(best, clamped);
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
    const reachAxis: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
      AutoMovieGeometryVector3.subtract(target, upper.worldPosition),
    );
    const normalAt: (cosine: number, sine: number) => IAutoMovieVector3 =
      prepareSweepNormal(reachAxis, pole.hinge);

    if (source.referencePose !== undefined) {
      const referenceMid: IAutoMovieResolvedBone = workspace.referenceLower();
      const referenceNormal: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
        reachAxis,
        AutoMovieGeometryVector3.subtract(
          referenceMid.worldPosition,
          upper.worldPosition,
        ),
      );
      if (AutoMovieGeometryVector3.length(referenceNormal) >= 1e-6) {
        best = betterPlant(
          best,
          rank(solve(AutoMovieGeometryVector3.normalize(referenceNormal))!),
        );
        if (canFinish(best)) return finish(best);
      }
    }

    const sweep: IPlantBendCandidate[] = [];
    for (const { angle, cosine, sine } of PLANT_SWEEP) {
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
          sweep[(index + PLANT_SWEEP_SEGMENTS - 1) % PLANT_SWEEP_SEGMENTS]!;
        const next: IPlantBendCandidate = sweep[(index + 1) % PLANT_SWEEP_SEGMENTS]!;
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
      let step: number = (2 * Math.PI) / PLANT_SWEEP_SEGMENTS;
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
