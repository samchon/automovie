import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointAxes,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import { AutoMovieGeometryDefaultJointAxes } from "../../kinematics/joint/AutoMovieGeometryDefaultJointAxes";
import type { AutoMovieGeometryMotionKinematics } from "../../motion/chain/AutoMovieGeometryMotionKinematics";
import { prepareFreeEffector } from "../motion-kinematics/prepareFreeEffector";
import { prepareHingeCharts } from "../motion-kinematics/prepareHingeCharts";
import { prepareProximalAngles } from "../motion-kinematics/prepareProximalAngles";
import type { IRig } from "./prepare-hinged-chain-source/IRig";
import { readHingeRange } from "./readHingeRange";

/**
 * Prepare what a hinged chain's rig alone fixes for its placements: the
 * hinge, both joints' clinical bases and decompositions, the hinge range, the
 * root's charts, the end joint's free reading and the swivel geometry before
 * any root frame. A limb prepares it once and every pose and target reuses it,
 * as pinocchio (b4a2283, `include/pinocchio/src/algorithm/kinematics.hxx`,
 * `forwardKinematics(model, data, q)`) builds its model once and each query
 * writes only its data.
 *
 * @param props The chain, its clinical axes and rest frames.
 * @param geometry The chain's rest geometry and clinical domains, from its rig
 *   constants or from a pose's articulation-free frames.
 * @param rig The rig's bases and bone records.
 * @param swivel The swivel geometry already prepared for the same chain and
 *   hinge, where the caller holds it.
 * @param oriented Whether placements request an effector rotation.
 * @returns The rig stage, or null when the mid joint is no hinge.
 */
export function prepareHingedChainRig(
  props: Pick<IAutoMovieFitChainToTargetProps, "chain" | "jointAxes" | "restFrames">,
  geometry: Pick<
    IAutoMoviePreparedChainPlant,
    | "upperDomain"
    | "lowerDomain"
    | "lowerOffset"
    | "lowerRotation"
    | "effectorOffset"
  >,
  rig: Pick<AutoMovieGeometryMotionKinematics.IHingedChainFitRig, "basis" | "bone">,
  oriented: boolean,
  swivel?: (
    upper: IAutoMovieHingedChainGeometry["upper"],
  ) => IAutoMovieHingedArmSwivel.IPrepared,
): IRig | null {
  if (
    geometry.lowerDomain.constraint === null ||
    geometry.lowerDomain.constraint.abduction !== null
  )
    return null;
  const axes: IAutoMovieJointAxes =
    props.jointAxes?.[props.chain.lower] ?? AutoMovieGeometryDefaultJointAxes;
  const upperBasis: IAutoMovieJointAxes = rig.basis(
    props.chain.upper,
    "decomposeJointRotation axes",
  );
  const lowerBasis: IAutoMovieJointAxes = rig.basis(
    props.chain.lower,
    "decomposeJointRotation axes",
  );
  return {
    hinge: axes.flexion,
    upperBasis,
    lowerBasis,
    range: readHingeRange(props, geometry, axes, lowerBasis),
    swivel:
      swivel ??
      AutoMovieGeometryHingedArmSwivel.prepare({
        midOffset: geometry.lowerOffset,
        midRest: geometry.lowerRotation,
        endOffset: geometry.effectorOffset,
        hinge: axes.flexion,
      }),
    proximal: prepareProximalAngles(props, geometry, upperBasis, lowerBasis),
    upperCharts: prepareHingeCharts(
      props.chain.upper,
      upperBasis,
      props.restFrames?.[props.chain.upper],
    ),
    effector: oriented ? prepareFreeEffector(props, rig) : null,
  };
}
