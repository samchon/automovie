import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "../../perform/internal/IPreparedLimbGoal";
import { prepareClampPreparedJoint } from "../../perform/internal/prepareClampPreparedJoint";
import { preparePreparedLimbGeometry } from "../../perform/internal/preparePreparedLimbGeometry";
import { prepareReadPosedLimb } from "../../perform/internal/prepareReadPosedLimb";
import { prepareReadPreparedRotation } from "../../perform/internal/prepareReadPreparedRotation";
import { prepareReadPreparedScalar } from "../../perform/internal/prepareReadPreparedScalar";
import { prepareReadPreparedVector } from "../../perform/internal/prepareReadPreparedVector";
import { prepareHumanAdaptiveKnots } from "../../internal/posture-curves/prepareHumanAdaptiveKnots";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../internal/HUMAN_ARM_TRAJECTORY_STEP";
import type { IHumanLegKey } from "./IHumanLegKey";
import type { IHumanLegKeys } from "../../internal/prepared-tracks/IHumanLegKeys";
import { polynomialThroughReads } from "./polynomialThroughReads";
import { prepareFrameHumanBone } from "../../internal/action-preparation/prepareFrameHumanBone";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { settleHumanLegAngle } from "../../internal/action-preparation/settleHumanLegAngle";

/**
 * Prepare a leg to close on its ankle in the world or a live support frame.
 *
 * A rocker can supply coupled placement curves and the leg parent's frame.
 * Its swivel then carries the foot's heading through the ankle's hinge limits.
 *
 * @param context The occurrence's body and displayed entry.
 * @param props The track window, ankle keys and optional settling second.
 * @param placement The optional coupled placement and its parent reader.
 *   Both use the track's action clock.
 * @returns The native closed-form limb track.
 */
export function prepareHumanLegTrack(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanLegKeys,
  placement?: IHumanLegPlacement,
): IAutoMovieMotionHumanPreparedLimb {
  const { body }: IAutoMovieMotionHumanActionContext = context;
  const limb: AutoMovieHumanLimb =
    props.side === "left" ? "leftLeg" : "rightLeg";
  const entered: IPreparedLimbGoal = prepareReadPosedLimb(body, limb)(
    prepareFrameHumanBone(
      body,
      body.chains[limb]!.parent!,
    )(body.poseResolution.read(context.entry.pose)),
    context.entry.pose,
  );
  const swivel: IAutoMovieMotionHumanPreparedCurve = settleHumanLegAngle(
    entered.swivel,
    props,
  );
  const twist: IAutoMovieMotionHumanPreparedCurve = settleHumanLegAngle(
    entered.twist,
    props,
  );
  return {
    type: "limb",
    limb,
    start: props.start,
    end: props.end,
    ...(props.input === undefined ? {} : { input: props.input }),
    position:
      placement?.position ??
      prepareHumanCurve({
        type: "vector",
        keys: props.keys.map(
          (key: IHumanLegKey): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
            type: key.type,
            time: key.time,
            value: key.ankle,
          }),
        ),
      }),
    rotation:
      placement?.rotation ??
      prepareHumanCurve({
        type: "rotation",
        keys: props.keys.map(
          (key: IHumanLegKey): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
            type: key.type,
            time: key.time,
            value: key.rotation,
          }),
        ),
      }),
    swivel:
      placement === undefined
        ? swivel
        : preparePlacementSwivel(body, limb, props, placement, swivel, twist),
    twist,
  };
}

/** Coupled ankle placement and the world frame from which the leg closes. */
interface IHumanLegPlacement extends Pick<
  IAutoMovieMotionHumanPreparedLimb,
  "position" | "rotation"
> {
  parent: (t: number) => IAutoMovieRigidTransform;
}

/**
 * Bake the nearest swivel that lets the ankle take its requested rotation.
 *
 * The ankle does not twist. The engine's immobile-axis roots give the knee
 * swivel that carries the change of heading about the hip-to-ankle line
 * (Tolani, Goswami and Badler 2000, section 3.3).
 */
function preparePlacementSwivel(
  body: IAutoMovieMotionHumanBody,
  limb: AutoMovieHumanLimb,
  props: IHumanLegKeys,
  placement: IHumanLegPlacement,
  swivel: IAutoMovieMotionHumanPreparedCurve,
  twist: IAutoMovieMotionHumanPreparedCurve,
): IAutoMovieMotionHumanPreparedCurve {
  const constants: IAutoMoviePrepareChainConstants.IConstants =
    body.chains[limb]!;
  const { effector, lower }: IAutoMoviePrepareChainConstants.IConstants["chain"] =
    constants.chain;
  const { DEG2RAD, inverse, multiply } = AutoMovieEngineQuaternion;
  const roots: ReturnType<
    typeof AutoMovieEngineKinematics.prepareImmobileAxisSwivels
  > =
    AutoMovieEngineKinematics.prepareImmobileAxisSwivels({
      basis: constants.rig.basis(effector, "decomposeJointRotation axes"),
      frame: AutoMovieEngineHumanoidRestFrame[effector],
      constraint: constants.rig.domain(effector).constraint,
    });
  const geometry: ReturnType<typeof preparePreparedLimbGeometry> =
    preparePreparedLimbGeometry(body, constants);
  const unturned: ReturnType<typeof AutoMovieEngineHingedArmSwivel.prepare> =
    AutoMovieEngineHingedArmSwivel.prepare({
      midOffset: constants.lowerOffset,
      midRest: constants.lowerRotation,
      endOffset: constants.effectorOffset,
      hinge: constants.hinge,
    });
  const clampLower: ReturnType<typeof prepareClampPreparedJoint> =
    prepareClampPreparedJoint(body, lower);
  const position: ReturnType<typeof prepareReadPreparedVector> =
    prepareReadPreparedVector(placement.position);
  const rotation: ReturnType<typeof prepareReadPreparedRotation> =
    prepareReadPreparedRotation(placement.rotation);
  const preferred: ReturnType<typeof prepareReadPreparedScalar> =
    prepareReadPreparedScalar(swivel);
  const turning: ReturnType<typeof prepareReadPreparedScalar> =
    prepareReadPreparedScalar(twist);
  const sign: number = props.side === "left" ? -1 : 1;
  const knots: ReturnType<typeof prepareHumanAdaptiveKnots> =
    prepareHumanAdaptiveKnots({
      start: props.start,
      end: props.keys.at(-1)!.time,
      requiredTimes: props.keys.map(({ time }: IHumanLegKey): number => time),
      finest: HUMAN_ARM_TRAJECTORY_STEP,
      tolerance: {
        kind: "absolute",
        absolute: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * DEG2RAD,
      },
      evaluate: (t: number): readonly number[] => {
        const preferredAngle: number = preferred(t);
        const near: number = (sign * preferredAngle) / DEG2RAD;
        const turn: number = turning(t) / DEG2RAD;
        const chain: IAutoMovieHingedChainGeometry = geometry(
          placement.parent(t),
          position(t),
          turn,
        );
        const read: ReturnType<typeof AutoMovieEngineHingedArmSwivel.prepare> =
          turn === 0 ? unturned : AutoMovieEngineHingedArmSwivel.prepare(chain);
        const target: IAutoMovieHingedArmSwivel.IPreparedTarget = read(
          chain.upper,
        ).target(chain.target, chain.range);
        const branches: readonly IAutoMovieHingedArmSwivel.IStop[] | null =
          target.branches();
        if (branches === null) return [preferredAngle];
        const first: IAutoMovieHingedArmSwivel.IStop = branches[0]!;
        const last: IAutoMovieHingedArmSwivel.IStop = branches.at(-1)!;
        const pose: ReturnType<typeof target.pose> = target.pose(
          last.shortfall < first.shortfall ? last.theta : first.theta,
        );
        const knee: IAutoMovieJointPose = body.projection.values(
          lower,
          clampLower(pose(0).lower).flexion,
          null,
          turn,
        );
        const end: IAutoMovieQuaternion = multiply(
          multiply(constants.lowerRotation, body.poseResolution.joint(knee)),
          constants.effectorBaseRotation,
        );
        const local: IAutoMovieQuaternion = multiply(
          inverse(chain.upper.worldRotation),
          rotation(t),
        );
        const endInverse: IAutoMovieQuaternion = inverse(end);
        const candidates: number[] | null = roots(
          (degrees: number): IAutoMovieQuaternion =>
            multiply(endInverse, multiply(inverse(pose(degrees).upper), local)),
        );
        let closest: number | undefined;
        for (const candidate of candidates ?? []) {
          const delta: number = AutoMovieEngineMath.wrapDegrees(candidate - near);
          if (closest === undefined || Math.abs(delta) < Math.abs(closest))
            closest = delta;
        }
        return [(near + (closest ?? 0)) * sign * DEG2RAD];
      },
    });
  const coefficients: number[] = [];
  for (let i: number = 1; i < knots.times.length; ++i) {
    const first: number = knots.times[i - 1]!;
    const last: number = knots.times[i]!;
    const span: number = last - first;
    coefficients.push(
      ...polynomialThroughReads(
        Array.from(
          { length: 6 },
          (_: unknown, j: number): number =>
            knots.trajectory.position(j === 5 ? last : first + (span * j) / 5)[0]!,
        ),
        span,
      ),
    );
  }
  return { times: knots.times, width: 1, degree: 5, coefficients };
}
