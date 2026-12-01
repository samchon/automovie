import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPour,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";

import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/* The source's allowed deviation from its asked up direction, degrees. */
const TIP_CONE: number = 10;
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

interface ILipTrajectory {
  phases: IAutoMovieMotionHumanPhases<string>;
  side: AutoMovieHumanSide;
  lip: IAutoMovieRigidTransform;
  outward: IAutoMovieVector3;
  receiving: {
    reader: IAutoMovieMotionHumanPropReader;
    opening: IAutoMovieRigidTransform;
  };
}

/*
 * Prepare the held lip's offset and the recipient's stage placements. During
 * tipping and righting the wrist moves around the lip placed above the mouth:
 * the lip's turn picks the wrist's turn, and that turn locates the wrist.
 * The carried planner fits and admits the arm as one trajectory.
 */
export function pourLipTrajectory(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPour.IParams>,
  { phases, side, lip, outward, receiving }: ILipTrajectory,
): IAutoMovieMotionHumanAuthoring.IPart {
  const { source, target, gap, tilt } = context.params;
  const ready: number = phases.at("tipStart");
  const flowStart: number = phases.at("flowStart");
  const flowEnd: number = phases.at("flowEnd");
  const relax: number = phases.at("retreatStart");
  const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready,
    relax,
    end: phases.duration,
    knots: [flowStart, flowEnd],
  };
  const resting: boolean =
    receiving.reader.restsThrough?.(context.start + phases.duration) === true;
  const above = (t: number): IAutoMovieVector3 => {
    const { position } = resting
      ? receiving.opening
      : AutoMovieMotionHumanFrame.at(context, {
          target: { type: "site", entity: target, site: "mouth" },
          seconds: t,
        });
    return { ...position, y: position.y + gap };
  };
  const approach: IAutoMovieVector3 = above(ready);
  const flow: IAutoMovieVector3 = resting ? approach : above(flowStart);
  const retreat: IAutoMovieVector3 = resting ? approach : above(relax);
  const hand: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.at(context, {
    target: { type: "link", link: `${side}Hand` },
    seconds: 0,
  });
  const inverseHand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.rotation,
  );
  const lipInHand: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    inverseHand,
    AutoMovieEngineVector3.subtract(lip.position, hand.position),
  );
  const handInLip: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    AutoMovieEngineQuaternion.multiply(inverseHand, lip.rotation),
  );
  const baselineUp: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    lip.rotation,
    UP,
  );
  const levelAxis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    baselineUp,
    UP,
  );
  const level: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
    levelAxis,
    (Math.atan2(
      AutoMovieEngineVector3.length(levelAxis),
      AutoMovieEngineVector3.dot(baselineUp, UP),
    ) *
      180) /
      Math.PI,
  );
  const upright: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    level,
    lip.rotation,
  );
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(UP, outward);
  const turn: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const freedom: IAutoMovieHumanLimbGoal["freedom"] = {
    type: "cone",
    axis: AutoMovieEngineQuaternion.rotateVector(inverseHand, baselineUp),
    from: 0,
    to: TIP_CONE,
  };

  // The eased ratio of a time between two instants, 0 before and 1 after.
  const prepareRatio = (
    start: number,
    end: number,
  ): ((t: number) => number) => {
    const length: number = end - start;
    return (t: number): number =>
      AutoMovieEngineMotionSampling.minimumJerkShare(
        Math.max(0, Math.min(1, (t - start) / length)),
      );
  };
  const tipIn: ReturnType<typeof prepareRatio> = prepareRatio(ready, flowStart);
  const tipOut: ReturnType<typeof prepareRatio> = prepareRatio(flowEnd, relax);
  const weightIn: ReturnType<typeof prepareRatio> = prepareRatio(
    span.start,
    ready,
  );
  const weightOut: ReturnType<typeof prepareRatio> = prepareRatio(
    relax,
    span.end,
  );
  const goal = (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieHumanLimbGoal => {
    const tipping: number = t <= flowEnd ? tipIn(t) : 1 - tipOut(t);
    const point: IAutoMovieVector3 =
      t <= flowEnd
        ? AutoMovieEngineVector3.lerp(approach, flow, tipping)
        : AutoMovieEngineVector3.lerp(retreat, flow, tipping);
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.multiply(turn(tilt * tipping), upright),
      handInLip,
    );
    return {
      ...AutoMovieMotionHumanArmTarget.goal(context.body, side, {
        surface: "wrist",
        shape: "relaxed",
        point,
        rotation,
        offset: lipInHand,
        bend: AutoMovieMotionHumanBend.hang(context.body, posture, side),
      }),
      elbow: "strain",
      freedom,
    };
  };

  for (const [index, t, position] of [
    [0, ready, approach],
    [1, flowStart, flow],
    [2, relax, retreat],
  ] as const) {
    const reach = AutoMovieMotionHumanReach.measure(context, {
      limb: `${side}Arm`,
      side,
      seconds: t,
      target: { type: "world", transform: { position, rotation: upright } },
      effector: { type: "held", prop: source, site: "lip" },
    });
    if (reach.slack < 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: `stages[${index}].goal.target`,
        value: reach.distance,
        feasible: {
          kind: "range",
          minimum: null,
          maximum: reach.reach,
          unit: "m",
        },
        reason: "the held lip cannot reach the mouth at that stage",
        fix: "move the recipient nearer or enter with a grip that reaches it",
      });
  }
  return AutoMovieMotionHumanAuthoring.part({
    primitives: [
      humanArmCarryCarried({
        body: context.body,
        side,
        from: span.start,
        to: span.end,
        rest: humanArmAnglesAngles(context.entry.pose, side),
        span,
        goal,
        weight: (t) => (t < ready ? weightIn(t) : 1 - weightOut(t)),
      }),
    ],
  });
}
