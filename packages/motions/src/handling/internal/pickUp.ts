import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPickUp,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { planPickUpGrasp } from "./planPickUpGrasp";
import { planHumanAction } from "../../compose/prepared/planHumanAction";
import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";

export const PICK_UP_INTERRUPTS: IAutoMovieMotionHumanPreparedCuts = {
  stand: [
    {
      window: { start: 0, end: "gripClosed" },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
    },
    {
      window: { start: "lifted", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
      keep: ["grip"],
    },
  ],
  walk: [
    {
      window: { start: "lifted", end: 1 },
      kind: "inertialize",
      entry: 0,
      blend: AutoMovieMotionHumanCut.blend("deliberate"),
      keep: ["grip"],
    },
  ],
};

/*
 * Reaching for a prop's grip, grasping it, lifting it clear and bringing it in
 * to carry.
 *
 * The hand takes the prop's grip affordance (`AutoMovieMotionHumanGrip.on`):
 * the reach-to-grasp transport aimed at the grip's width, the digits closing
 * on its solids, and custody of the prop from the closure, so the hand keeps
 * it through later actions until a put down or a hand over takes it. A grip
 * beyond the standing arm is reached by the reach's recourse: the body lowers
 * (a lean at a counter, a stoop or a squat for a low grip), turns, and takes a
 * step, and straightens again with the prop. After the load phase that
 * precedes lift-off (Johansson and Westling 1984, Exp. Brain Res. 56:550) the
 * prop rises `lift` metres straight up clear of its support, and is then
 * brought in to the carrying place at the side, the elbow flexed and the
 * forearm ahead (the `carry` place), where a walk or a run carries it. It is
 * carried upright: it keeps its up on the vertical as it was lifted, turning
 * only about the vertical as the arm carries it most comfortably, so a cup
 * carried to the side stays level.
 *
 * A second hand steadies a prop the other already carries: it takes the grip
 * without a lift and leaves the prop where the carrying hand holds it. A pick
 * up with a lift of 0 likewise takes the hold where the prop rests, as each
 * hand takes one handle of a carton before a two-handed carry.
 *
 * Events: `gripClosed`, `liftOff`, `lifted`, `upright` as the prop is carried.
 * A pick up cut into a stand before `gripClosed` abandons the reach; after
 * `lifted` it continues into a stand, a walk, a put down or a hand over.
 *
 * Refusals: `parameter` on `lift` for a negative lift, and for a lift asked of
 * a second hand on a prop the other carries; the grip's refusals of a missing
 * affordance, a prop without solids, a grasp no use serves and a grip out of
 * reach.
 */
export function preparePickUp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPickUp.IParams>,
  widthOf: (
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IWidth,
  ) => number,
  gripOn: (
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanGrip.IOn<string>,
  ) => IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanAuthoring.IPrepare {
  const calibrated: IAutoMovieMotionHumanActionPlan | undefined =
    planPickUpGrasp.calibrated(context);
  if (calibrated !== undefined) {
    const plan = planHumanAction(calibrated, context);
    return {
      phases: AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "pickup", length: plan.end, fixed: true, event: false },
        ],
      }),
      base: prepareHumanPlan(plan),
      parts: [],
      decisive: "gripClosed",
    };
  }
  const params: IAutoMovieMotionHumanPickUp.IParams = context.params;
  const side: AutoMovieHumanSide = params.hand ?? "right";
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  // A second hand on a prop the other carries steadies it: no lift of its own.
  const steadying: boolean = context.entry.holds[other] === params.prop;
  if (steadying && params.lift !== undefined && params.lift !== 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "lift",
      value: params.lift,
      feasible: { kind: "range", minimum: 0, maximum: 0, unit: "m" },
      reason: `the ${other} hand already carries ${params.prop}, so the ${side} hand only steadies it`,
      fix: "leave the lift out, or let the carrying hand lift it",
    });
  const lift: number = steadying
    ? 0
    : (params.lift ??
      AutoMovieMotionHumanDefaults.number(context, { key: "lift.height" })
        .value);
  AutoMovieMotionHumanRefusal.Bound.least("lift", lift, 0, "m");
  // A grip taken with no lift (a steadying hand, or a hold taken where the
  // prop rests, as both hands take a carton) leaves the prop where it is.
  const lifting: boolean = lift > 0;
  const grip: IAutoMovieMotionFrameTargetSite = {
    type: "site",
    entity: params.prop,
    site: params.handle,
  };
  const { measured, frame: taken }: IAutoMovieMotionHumanReach.IMeasuredFrame =
    AutoMovieMotionHumanReach.prepareMeasureFrame(context, {
      limb: side === "left" ? "leftArm" : "rightArm",
      side,
      target: grip,
    })(0);
  const reach: number = measured.travel;
  const width: number = widthOf(context, {
    target: grip,
    side,
  });
  // Where the grip lies as the action enters, the lifted place straight above
  // it, and how far the carrying place lies from there.
  const raised: IAutoMovieVector3 = AutoMovieEngineVector3.add(taken.position, {
    x: 0,
    y: lift,
    z: 0,
  });
  const carry: IAutoMovieMotionFrameTarget = {
    type: "place",
    name: "carry",
    side,
  };
  const carrying: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: carry },
  )(0);
  const carried: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(carrying.position, raised),
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "reach",
          length: { type: "aimed", reach, target: width },
          event: false,
        },
        {
          name: "gripClosed",
          length: AutoMovieMotionHumanDefaults.number(context, {
            key: "grip.load",
          }).value,
          still: true,
          // Grip.on publishes the closure; the clock only places it.
          event: false,
        },
        ...(!lifting
          ? []
          : [
              // The held prop is carried onto a goal, the raised place and
              // then the carrying place, so each move takes the performer's
              // aimed time to a point (Fitts, `AutoMovieMotionHumanVariation
              // .accuracy`), as its submovements are timed; a free hand's
              // transport time gave a held 178 mm carry under half of it.
              {
                name: "liftOff",
                length: { type: "aimed" as const, reach: lift, target: 0 },
              },
              {
                name: "lifted",
                length: { type: "aimed" as const, reach: carried, target: 0 },
              },
            ]),
      ],
      names: lifting
        ? { end: "upright" }
        : { gripClosed: "lifted", end: "upright" },
    });
  const stages: IAutoMovieMotionHumanReach.IStage<string>[] = !lifting
    ? []
    : [
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: params.prop, site: params.handle },
            // The load phase holds the prop on its support: it leaves it
            // only at the lift-off.
            target: { type: "world", transform: taken },
            align: "frame",
          },
          start: "liftOff",
        },
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: params.prop, site: params.handle },
            // Straight up, the grip's attitude kept.
            target: {
              type: "world",
              transform: { position: raised, rotation: taken.rotation },
            },
            align: "frame",
          },
          start: "lifted",
        },
        {
          type: "goal",
          goal: {
            effector: { type: "held", prop: params.prop, site: params.handle },
            // Brought in upright: the prop keeps its up on the vertical as it
            // was lifted, so an open container carried to the side spills
            // nothing, and its turn about the vertical is free, which the arm
            // takes as it carries most comfortably. The angle between the prop's up and
            // the world's is held at zero, the turn about the vertical left
            // free (Drake a09e193,
            // `multibody/inverse_kinematics/angle_between_vectors_constraint.h`).
            target: carry,
            offset: {
              position: { x: 0, y: 0, z: 0 },
              rotation: AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.inverse(carrying.rotation),
                taken.rotation,
              ),
            },
            align: "frame",
            freedom: {
              type: "cylinder",
              axis: AutoMovieEngineQuaternion.rotateVector(
                AutoMovieEngineQuaternion.inverse(taken.rotation),
                { x: 0, y: 1, z: 0 },
              ),
            },
          },
          start: "end",
        },
      ];
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      gripOn(context, {
        phases,
        target: grip,
        side,
        time: "gripClosed",
        ...(params.along === undefined ? {} : { along: params.along }),
        ...(params.use === undefined ? {} : { use: params.use }),
        stages,
      }),
    ],
    decisive: "gripClosed",
  };
}
