import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidSocket,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBicycleEffort,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanTrunkPoseIncline } from "../trunk-pose/prepareHumanTrunkPoseIncline";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import {
  HUMAN_BICYCLE_EFFORT_DATA_FIT,
  HUMAN_BICYCLE_EFFORT_DATA_INCLINE,
  HUMAN_BICYCLE_EFFORT_DATA_FORWARD,
  HUMAN_BICYCLE_EFFORT_DATA_SIDES,
  HUMAN_BICYCLE_EFFORT_DATA_INTERVALS,
} from "./HumanBicycleEffortData";
import { prepareHumanMountRiderAnkled } from "../rider-placement/mount-transfers/HumanMountRider";
import { humanRideRide, HUMAN_RIDE_TAKE } from "../rider-placement/riding/HumanRide";
import type {
  WorkingSeatRidePlan,
  IWorkingSeatRidePlanPlan,
  IWorkingSeatRidePlanWritten,
} from "../rider-placement/equestrian/WorkingSeatRidePlan";
import { humanBicycleEffortTimeline } from "./humanBicycleEffortTimeline";
import { point as seatedPoint } from "../seated-placement/seated/point";

/*
 * Rise from the saddle while both feet follow their pedals and both hands
 * follow the handlebar. The seated ride provides the moving contact targets. A
 * smooth rise into and out of the authored clearance moves the pelvis up and
 * forward, and the ankle is refit about its pedal point under the new hip. The
 * entry seat and each sole's ball must already align with their named supports.
 * The law uses the distinct body/support states described by the in-field
 * seated and standing sprint study https://www.mdpi.com/1424-8220/24/11/3453 .
 * Its clearance, timing and fore-aft transfer are staging decisions.
 */
export const HumanBicycleEffort: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanBicycleEffort> =
  {
    name: "bicycleEffort",
    interrupts: {
      any: [
        { window: { start: 0, end: "seatOff" }, kind: "inertialize", entry: 0 },
        { window: { start: "seatOn", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    yields: ["head"],
    plan: planHumanBicycleEffort,
  };

/*
 * Rise from the saddle while both feet follow their pedals and both hands
 * follow the handlebar. The seated ride provides the moving contact targets. A
 * smooth rise into and out of the authored clearance moves the pelvis up and
 * forward, and the ankle is refit about its pedal point under the new hip. The
 * entry seat and each sole's ball must already align with their named supports.
 * The law uses the distinct body/support states described by the in-field
 * seated and standing sprint study https://www.mdpi.com/1424-8220/24/11/3453 .
 * Its clearance, timing and fore-aft transfer are staging decisions.
 */
function planHumanBicycleEffort(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBicycleEffort>,
): IAutoMovieMotionHumanActionPlan {
  const { body, entry, params }: typeof context = context;
  const {
    on,
    seat,
    feet,
    hands,
    duration,
    seatOff,
    up,
    lower,
    seatOn,
    lift,
  }: typeof params = params;
  const events: IAutoMovieMotionEvent[] = humanBicycleEffortTimeline(params);

  const bicycle: ReturnType<typeof context.prop> = context.prop(on);
  const points: readonly string[] = [
    seat,
    feet.left,
    feet.right,
    hands.left,
    hands.right,
  ];
  const state: Readonly<Record<string, number>> =
    bicycle.state?.(context.offset) ?? {};
  function point(
    id: string,
  ): IAutoMovieMotionHumanProp.IPlacedPoint | undefined {
    return bicycle.prop.point?.(id)?.(context.offset, state);
  }
  const saddle: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
    point(seat);
  const leftPedal: IAutoMovieMotionHumanProp.IPlacedPoint | undefined = point(
    feet.left,
  );
  const rightPedal: IAutoMovieMotionHumanProp.IPlacedPoint | undefined = point(
    feet.right,
  );
  if (
    !distinct(points) ||
    saddle === undefined ||
    leftPedal === undefined ||
    rightPedal === undefined ||
    point(hands.left) === undefined ||
    point(hands.right) === undefined ||
    !entry.feet.left.planted ||
    !entry.feet.right.planted ||
    entry.supports.some(
      (support): boolean =>
        support.part === "seat" &&
        support.support.kind === "prop" &&
        support.support.subject !== on,
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "on",
      value: on,
      feasible: null,
      reason:
        "the effort needs its own saddle and distinct pedal and grip points under an established seated rider",
      fix: "seat the rider with both feet on the named bicycle and supply both pedal and grip points",
    });
  if (entry.base.kind === "seated") {
    const affordances: readonly IAutoMovieAffordance[] | undefined =
      bicycle.prop.affordances;
    const seatGeometry: IAutoMovieAffordance | undefined = affordances?.find(
      (affordance): boolean =>
        affordance.id === seat && affordance.kind === "seat",
    );
    if (affordances !== undefined && seatGeometry === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "seat",
        value: seat,
        feasible: null,
        reason: "the named point is not a saddle affordance",
        fix: "name the bicycle's saddle affordance",
      });
    const depth: number | undefined =
      seatGeometry === undefined ? entry.base.seat?.depth : seatGeometry.depth;
    const saddleOffset: IAutoMovieVector3 = seatedPoint(body, {
      at: { x: 0, y: 0, z: 0 },
      yaw: 0,
      ...(depth === undefined ? {} : { depth }),
    });
    const saddleRotation: IAutoMovieQuaternion =
      saddle.rotation ??
      AutoMovieEngineQuaternion.multiply(
        bicycle.frame(context.offset).rotation,
        seatGeometry?.frame.rotation ?? AutoMovieEngineQuaternion.identity(),
      );
    const expectedSeat: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      saddle.point,
      AutoMovieEngineQuaternion.rotateVector(saddleRotation, saddleOffset),
    );
    const sockets: typeof body.surfaces.sockets = body.surfaces.sockets;
    const bones: IAutoMovieResolvedBones = preparePoseBones(body, [
      sockets.seat.bone,
      sockets.ballLeft.bone,
      sockets.ballRight.bone,
    ])(entry.pose);
    function align(
      axis: string,
      name: AutoMovieHumanoidSocket,
      expected: IAutoMovieVector3,
    ): void {
      const socket: (typeof sockets)[AutoMovieHumanoidSocket] = sockets[name];
      const displayed: IAutoMovieVector3 =
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
          socket,
        )(bones[AutoMovieEngineBoneIndex[socket.bone]]!);
      const gap: number = AutoMovieEngineVector3.distance(displayed, expected);
      if (gap <= HUMAN_BICYCLE_EFFORT_DATA_FIT) return;
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis,
        value: gap,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: HUMAN_BICYCLE_EFFORT_DATA_FIT,
          unit: "m",
        },
        reason:
          "the entered rider's contact is out of alignment with the named bicycle point",
        fix: "seat the rider on the named saddle and both pedals before beginning the effort",
      });
    }
    align("seat", "seat", expectedSeat);
    align("feet.left", "ballLeft", leftPedal.point);
    align("feet.right", "ballRight", rightPedal.point);
  }
  const { postureWithFrame, ...ride }: IWorkingSeatRidePlanPlan =
    humanRideRide.plan({
      ...context,
      params: { on, seat, feet, hands, duration },
    });
  const rise: number = up - seatOff;
  const settle: number = seatOn - lower;
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const incline: ReturnType<typeof prepareHumanTrunkPoseIncline> =
    prepareHumanTrunkPoseIncline();
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  const ankling: Readonly<
    Record<AutoMovieHumanSide, ReturnType<typeof prepareHumanMountRiderAnkled>>
  > = {
    left: prepareHumanMountRiderAnkled(body, "left"),
    right: prepareHumanMountRiderAnkled(body, "right"),
  };

  /*
   * Move the pelvis relative to the bicycle while retaining the ridden grip and
   * pedal targets.
   */
  function posture(t: number): IAutoMovieMotionHumanPosture {
    if (t < seatOff || t >= seatOn) return ride.posture(t);
    const { posture: riding, frame }: IWorkingSeatRidePlanWritten =
      postureWithFrame(t);

    const weight: number =
      share((t - seatOff) / rise) * (1 - share((t - lower) / settle));
    const height: number = weight * lift;
    const inclined: ReturnType<typeof incline> = incline(
      riding.joints,
      HUMAN_BICYCLE_EFFORT_DATA_INCLINE * weight,
      0,
    );
    const out: IAutoMovieMotionHumanPosture = {
      ...riding,
      root: AutoMovieEngineVector3.add(
        riding.root,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
          x: 0,
          y: height,
          z: HUMAN_BICYCLE_EFFORT_DATA_FORWARD * height,
        }),
      ),
      joints: inclined.joints,
      limbs: { ...riding.limbs },
    };
    const heading: IAutoMovieQuaternion = humanPostureHeading(out);
    const hips: ReturnType<typeof hipsOf> = hipsOf(
      out.root,
      heading,
      out.joints.hips,
    );
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      heading,
      {
        x: 0,
        y: 0,
        z: body.measure.thigh,
      },
    );
    for (const side of HUMAN_BICYCLE_EFFORT_DATA_SIDES) {
      const goal: IAutoMovieHumanLimbGoal = (
        side === "left" ? riding.limbs.leftLeg : riding.limbs.rightLeg
      )!;
      const ankled: IAutoMovieHumanLimbGoal = ankling[side](
        { ...goal, bend: AutoMovieEngineVector3.add(hips[side], forward) },
        hips[side],
        heading,
      );
      if (side === "left") out.limbs.leftLeg = ankled;
      else out.limbs.rightLeg = ankled;
    }
    return out;
  }

  // Check achievable displayed joints before declaring a supported effort.
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const phases: readonly { start: number; end: number }[] = [
    { start: seatOff, end: up },
    { start: up, end: lower },
    { start: lower, end: seatOn },
  ];
  for (const { start, end } of phases) {
    for (
      let index: number = 0;
      index <= HUMAN_BICYCLE_EFFORT_DATA_INTERVALS;
      ++index
    ) {
      const t: number =
        start + ((end - start) * index) / HUMAN_BICYCLE_EFFORT_DATA_INTERVALS;
      const sample: IAutoMovieMotionHumanPosture = posture(t);
      const bones: IAutoMovieResolvedBones = posed(resolve(sample).pose);
      for (const side of HUMAN_BICYCLE_EFFORT_DATA_SIDES) {
        for (const [bone, limb] of [
          [`${side}Hand`, `${side}Arm`],
          [`${side}Foot`, `${side}Leg`],
        ] as const) {
          const goal: IAutoMovieHumanLimbGoal | undefined = sample.limbs[limb];
          const joint: IAutoMovieResolvedBone =
            bones[AutoMovieEngineBoneIndex[bone]]!;
          if (
            goal !== undefined &&
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(joint.worldPosition, goal.point),
            ) <= HUMAN_BICYCLE_EFFORT_DATA_FIT
          )
            continue;
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: limb,
            value: t,
            feasible: null,
            reason: `the cyclist loses the ${bone} contact at ${t.toFixed(3)} s`,
            fix: "lower the effort clearance or fit the saddle, pedals and grips to the rider",
          });
        }
      }
    }
  }

  const seatContact: IAutoMovieMotionHumanContactWindow = ride.contacts.find(
    (window: IAutoMovieMotionHumanContactWindow): boolean =>
      window.part === "seat",
  )!;
  const barContacts: IAutoMovieMotionHumanContactWindow[] =
    HUMAN_BICYCLE_EFFORT_DATA_SIDES.map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanContactWindow => ({
        part: `${side}Hand`,
        kind: "grip",
        start: HUMAN_RIDE_TAKE / duration,
        end: 1,
        support: { kind: "prop", subject: on },
      }),
    );
  return {
    ...ride,
    events,
    contacts: [
      ...ride.contacts.filter(
        (window: IAutoMovieMotionHumanContactWindow): boolean =>
          window.part !== "seat",
      ),
      { ...seatContact, end: seatOff / duration },
      { ...seatContact, start: seatOn / duration },
      ...barContacts,
    ],
    posture,
  };
}

/*
 * Whether no two of the named points are the same.
 */
function distinct(points: readonly string[]): boolean {
  for (let i: number = 0; i < points.length; ++i)
    for (let j: number = i + 1; j < points.length; ++j)
      if (points[i] === points[j]) return false;
  return true;
}
