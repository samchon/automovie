import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieJointRotationFrame,
  IAutoMoviePrepareChainRigConstants,
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryDistalEndSwivelReadings } from "../../kinematics/inverse/AutoMovieGeometryDistalEndSwivelReadings";
import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
import { AutoMovieGeometrySwingTwistRange } from "../../kinematics/joint/AutoMovieGeometrySwingTwistRange";
import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { ISwivelJoint } from "../joint-rom/ISwivelJoint";
import { prepareBoxExcludedSwivels } from "../joint-rom/prepareBoxExcludedSwivels";
import { prepareBoxLeastSwivels } from "../joint-rom/prepareBoxLeastSwivels";
import { prepareDistalEndSwivelArcs } from "../joint-rom/prepareDistalEndSwivelArcs";
import { prepareDistalEndSwivelMiss } from "../joint-rom/prepareDistalEndSwivelMiss";
import { prepareHingedSwivelFeasible } from "../joint-rom/prepareHingedSwivelFeasible";
import { prepareImmobileAxisSwivels } from "../joint-rom/prepareImmobileAxisSwivels";
import { prepareReadsSwingTwistFrame } from "../joint-rom/prepareReadsSwingTwistFrame";
import type { IHingedCandidateModel } from "./IHingedCandidateModel";
import type { IHingedEnd } from "./IHingedEnd";
import type { IHingedRotationModel } from "./IHingedRotationModel";
import { INSIDE_SWIVEL } from "./INSIDE_SWIVEL";
import { prepareHingedEnd } from "./prepareHingedEnd";
import { prepareHingedRotationModel } from "./prepareHingedRotationModel";

/**
 * Prepare the joint charts once per immutable chain, before placing its root.
 * As in Pinocchio b4a2283, kinematics.hxx, forwardKinematics(model, data, q),
 * the model contains no pose, goal or mutable solver data.
 */
export function prepareHingedCandidateModel(
  source: Pick<IAutoMovieFitChainToTargetProps, "chain" | "skeleton" | "restFrames" | "jointAxes">,
  prepared: IAutoMoviePrepareChainRigConstants.IFixed,
  rig: Omit<IAutoMoviePrepareChainRigConstants.IRig, "span">,
): IHingedCandidateModel {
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
          AutoMovieGeometrySwingTwistRange.of(source.chain.upper));
  const end: IHingedEnd = prepareHingedEnd(source, rig);

  const length: number = AutoMovieGeometryVector3.length(
    prepared.effectorOffset,
  );
  const along: IAutoMovieVector3 | null =
    length > 1e-12
      ? AutoMovieGeometryVector3.scale(prepared.effectorOffset, 1 / length)
      : null;
  const pointed: AutoMovieGeometryDistalEndSwivelReadings.IProps | null =
    along === null
      ? null
      : {
          basis: end.basis,
          frame: end.frame,
          constraint: end.constraint,
          axis: AutoMovieGeometryQuaternion.rotateVector(end.restInverse, along),
        };
  const distalAlongTwist: boolean =
    along !== null &&
    distal &&
    Math.abs(
      AutoMovieGeometryVector3.dot(
        AutoMovieGeometryVector3.normalize(lowerBasis.twist),
        along,
      ),
    ) >
      1 - 1e-9;
  const forward: 1 | -1 =
    along !== null && AutoMovieGeometryVector3.dot(lowerBasis.twist, along) > 0
      ? 1
      : -1;
  const rootJoint: ISwivelJoint = {
    basis: upperBasis,
    frame: upperFrame,
    constraint: upperConstraint,
    joint:
      rig.upperRange ?? AutoMovieGeometrySwingTwistRange.of(source.chain.upper),
  };
  const rotation: IHingedRotationModel = prepareHingedRotationModel(
    source,
    prepared,
    lowerBasis,
    rig,
  );
  return {
    rotation, lowerBasis, lowerFrame, distal, end, along, forward, distalAlongTwist,
    scoreUpper: AutoMovieGeometryKinematicsJointRotation.prepareScoreDecomposedJointRotation(
      upperBasis, upperFrame, prepared.upperDomain,
    ),
    upperRotated: upperRange !== undefined &&
      prepareReadsSwingTwistFrame(upperRange)(upperBasis, upperFrame),
    feasible: prepareHingedSwivelFeasible(rootJoint),
    excluded: prepareBoxExcludedSwivels(rootJoint),
    least: prepareBoxLeastSwivels(rootJoint),
    immobile: prepareImmobileAxisSwivels(end),
    boxArcs: pointed !== null && distal
      ? prepareDistalEndSwivelArcs({ ...pointed, margin: -INSIDE_SWIVEL })
      : null,
    endReadings: pointed !== null && distalAlongTwist
      ? AutoMovieGeometryDistalEndSwivelReadings.prepare(pointed)
      : null,
    boxMiss: pointed !== null && distalAlongTwist
      ? prepareDistalEndSwivelMiss(pointed)
      : null,
  };
}
