import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_GRIP_CANDIDATES_TURNS } from "../../internal/grasp/HUMAN_GRIP_CANDIDATES_TURNS";
import { humanReachTrajectoryOwn } from "../../internal/reach-placement/humanReachTrajectoryOwn";
import { prepareHumanReachTrajectoryArm } from "../../internal/reach-placement/prepareHumanReachTrajectoryArm";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";
import {
  prepareAssembleHumanPosture,
} from "../../internal/body-kinematics/prepareAssembleHumanPosture";
import { prepareFitHumanLimb } from "../../internal/arm-pose-planning/prepareFitHumanLimb";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareHumanBeneath } from "../../internal/reference-frames/prepareHumanBeneath";

/**
 * Fit the palm to a body site at closure. A body site's tangent frame labels
 * the surface but supplies no handle axis. Rank rolls about its normal, with
 * the declared tangent first, and keep the first that seats the palm with a
 * hinged arm. The contact point and opposing normals are common to all rolls.
 */
export function prepareHumanGripBodyGoal<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IOn<Instant>,
  time: number,
): IAutoMovieMotionHumanEffectorGoal {
  const { body, entry } = context;
  const side: AutoMovieHumanSide = props.side;
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  const on: AutoMovieHumanoidBone | undefined =
    humanReachTrajectoryOwn(context, props.target);
  const base: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side, surface: "palm" },
    target: props.target,
    align: "contact",
    freedom: props.freedom ?? { type: "fixed" },
  };
  // A partner's position can recruit the base through Reach.arm. A self site
  // rides the body and needs a roll resolved against that body's contact pose.
  if (on === undefined) return base;
  const chain = body.chains[limb]!.chain;
  if (on === chain.upper || on === chain.lower || on === chain.effector)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "target",
      value: props.target.site,
      reason: `the ${limb} would have to follow a site on its own moving chain`,
      fix: "use the other hand to grip this site",
    });
  const beneath: IAutoMovieMotionHumanActionContext =
    props.beneath === undefined
      ? context
      : { ...context, beneath: [...(context.beneath ?? []), props.beneath] };
  const posture: IAutoMovieMotionHumanPosture = prepareHumanBeneath(beneath)(
    time,
  );
  const pose: IAutoMoviePose = beneath.beneath?.length
    ? prepareAssembleHumanPosture(body)(posture).pose
    : entry.pose;
  const wrist: AutoMovieHumanoidBone = `${side}Hand`;
  const readHand = preparePoseBones(body, [wrist]);
  const palm = HumanHand.prepareOffset(body, side, "palm", "relaxed")();
  const fit = prepareFitHumanLimb(body, limb);
  const roll = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const normalLimit: number = Math.cos(
    (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
  );
  for (const turn of BODY_ROLLS) {
    const goal: IAutoMovieMotionHumanEffectorGoal =
      turn === 0
        ? base
        : {
            ...base,
            offset: { position: { x: 0, y: 0, z: 0 }, rotation: roll(turn) },
          };
    const key: IAutoMovieHumanLimbGoal = prepareHumanReachTrajectoryArm(context, {
      side,
      goal,
      shape: "relaxed",
      opening: time,
      contact: time,
      back: 0,
      uses: [],
      variations: [],
      ...(props.elbow === undefined ? {} : { bend: props.elbow }),
    })(posture, time);
    const fitted = fit(pose, { ...key, touch: true }, []);
    if (fitted.seed === null) continue;
    const shown: IAutoMovieResolvedBone = readHand(fitted.pose)[
      AutoMovieEngineBoneIndex[wrist]
    ]!;
    const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      key.point,
      AutoMovieEngineQuaternion.rotateVector(key.rotation!, palm.point),
    );
    const displayed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      shown.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(shown.worldRotation, palm.point),
    );
    if (
      AutoMovieEngineVector3.distance(displayed, contact) <=
        AutoMovieEngineFilmTolerance.SITE &&
      AutoMovieEngineVector3.dot(
        AutoMovieEngineQuaternion.rotateVector(shown.worldRotation, palm.normal),
        AutoMovieEngineQuaternion.rotateVector(key.rotation!, palm.normal),
      ) >= normalLimit
    )
      return goal;
  }
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "target",
    value: props.target.site,
    feasible: null,
    reason: `the ${limb} cannot seat its palm on ${props.target.site} at ${time} s with its wrist and elbow in range`,
    fix: "bring the site into the hand's reach or stage the body to expose the site",
  });
}

/** Rank rolls in the existing round grasp family nearest its declared tangent. */
const BODY_ROLLS: readonly number[] = [...HUMAN_GRIP_CANDIDATES_TURNS.round].sort(
  (a: number, b: number): number => Math.abs(a) - Math.abs(b),
);
