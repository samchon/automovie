import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPlayground,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanRideRide } from "../../internal/rider-placement/riding/HumanRide";
import type { IHumanMaterialContactInterval } from "../../posture/internal/IHumanMaterialContactInterval";
import { prepareHumanFootAt } from "../../posture/internal/prepareHumanFootAt";
import { prepareHumanFootOffset } from "../../posture/internal/prepareHumanFootOffset";
import { prepareHumanFootSockets } from "../../posture/internal/prepareHumanFootSockets";
import { prepareHumanMaterialContactIntervals } from "../../posture/internal/prepareHumanMaterialContactIntervals";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * Ride a seesaw seat: the seated ride with the hands on the handles
 * (`HumanRide`), and the feet planted on the ground while the seat is so low
 * that the soles, hanging below it as the seated entry holds them, would meet
 * the ground, so the rider can push off. Each foot is placed where its knee is
 * ahead of the seat just before it comes that low, stays while it is, and is
 * lifted just after it rises again; no ankle ever goes below its height over
 * the ground.
 * Parameter context: The seated entry, the beam and its points.
 * Returns: The ride with the ground contacts of the low end.
 * For a ride the seat refuses.
 */
export function HumanSeesawRide(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlayground.ISeesawRideParams>,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const {
    on,
    seat,
    hands,
    duration: end,
  }: IAutoMovieMotionHumanPlayground.ISeesawRideParams = context.params;
  const ground: number = context.params.ground ?? 0;
  const ride: IAutoMovieMotionHumanActionPlan = humanRideRide.plan({
    ...context,
    params: { on, duration: end, seat, hands },
  });
  const posed: IAutoMovieSkeletonPoseResolution.IBoneDemand =
    body.poseResolution.prepareBones(SOLES);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const bonesAt = (t: number): IAutoMovieResolvedBones =>
    posed.map(resolve(ride.posture(t)).pose);
  // The lower of a foot's soles at a second, in the ride's own world.
  function prepareSole(
    side: AutoMovieHumanSide,
  ): (t: number) => IAutoMovieMotionHumanFoot.ISocket {
    const sockets: ReturnType<typeof prepareHumanFootSockets> =
      prepareHumanFootSockets(body, side);
    return (t: number): IAutoMovieMotionHumanFoot.ISocket =>
      sockets(bonesAt(t)).reduce((a, b) => (a.point.y <= b.point.y ? a : b));
  }
  function prepareSide(
    side: AutoMovieHumanSide,
    part: "leftFoot" | "rightFoot",
    leg: `${AutoMovieHumanSide}Leg`,
    socket: "Left" | "Right",
  ): ISide {
    const sole: (t: number) => IAutoMovieMotionHumanFoot.ISocket =
      prepareSole(side);
    const lows: ILow[] = prepareHumanMaterialContactIntervals(
      0,
      ride.end,
    )((t: number): number => sole(t).point.y - ground).map(
      ({ start, end }: IHumanMaterialContactInterval): ILow => {
      const shown: IAutoMovieMotionHumanFoot.ISocket = sole(start);
      const planted: IAutoMovieMotionHumanFoot.ISocket = {
        ...shown,
        point: { ...shown.point, y: ground },
      };
      const placed: IAutoMovieMotionHumanFoot.IPlacement = prepareHumanFootAt(
        body,
        side,
        planted.socket,
      )(ride.posture(start).yaw, 0)(planted.point);
      const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        placed.rotation,
        {
          x: 0,
          y: 0,
          z: body.measure.thigh,
        },
      );
      return {
        start,
        end,
        socket: planted,
        planted: placed,
        offset: prepareHumanFootOffset(body, side, planted.socket)(),
        knee: AutoMovieEngineVector3.add(placed.ankle, ahead),
        bottom: placed.ankle.y + body.measure.shank,
      };
      },
    );
    const held: (t: number) => ILow | undefined =
      AutoMovieEngineKeyframeSearch.prepareFirstContaining(lows);
    const nearby = AutoMovieEngineKeyframeSearch.prepareFirstContaining(
      lows.map((phase: ILow) => ({
        start: phase.start - PLACE,
        end: phase.end + PLACE,
        phase,
      })),
    );
    return {
      part,
      leg,
      socket,
      lows,
      held,
      near: (t: number): ILow | undefined => nearby(t)?.phase,
    };
  }
  const sides: ISide[] = [
    prepareSide("left", "leftFoot", "leftLeg", "Left"),
    prepareSide("right", "rightFoot", "rightLeg", "Right"),
  ];
  const contacts: IAutoMovieMotionHumanContactWindow[] = ride.contacts.filter(
    (contact): boolean =>
      contact.part !== "leftFoot" && contact.part !== "rightFoot",
  );
  for (const side of sides)
    for (const interval of side.lows)
      contacts.push({
        part: side.part,
        kind: "plant",
        start: interval.start / ride.end,
        end: interval.end / ride.end,
        support: { kind: "ground", height: ground },
        socket: interval.socket.socket,
        material: {
          bone: body.surfaces.sockets[`${interval.socket.socket}${side.socket}`]
            .bone,
          point: { ...interval.socket.point, y: 0 },
          normal: { x: 0, y: 1, z: 0 },
          clearance: 0,
        },
      });
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return {
    ...ride,
    contacts,
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = ride.posture(t);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      for (const side of sides) {
        const held: ILow | undefined = side.held(t);
        const interval: ILow | undefined = held ?? side.near(t);
        if (interval === undefined) continue;
        const weight: number =
          held !== undefined
            ? 1
            : t < interval.start
              ? share(1 - (interval.start - t) / PLACE)
              : 1 - share((t - interval.end) / PLACE);
        const goal: IAutoMovieVector3 = interval.planted.ankle;
        const carried: IAutoMovieHumanLimbGoal | undefined =
          posture.limbs[side.leg];
        const knee: IAutoMovieVector3 = {
          ...interval.knee,
          y: Math.max(interval.bottom, posture.root.y),
        };
        limbs[side.leg] =
          carried === undefined
            ? {
                point: goal,
                bend: knee,
                rotation: interval.planted.rotation,
                planted: held !== undefined,
                contact: interval.offset,
              }
            : {
                ...carried,
                // The foot comes down onto the ground and lifts off it on
                // an arc, never dragging across it.
                point: AutoMovieEngineVector3.add(
                  AutoMovieEngineVector3.prepareLerp(carried.point, goal)(weight),
                  {
                    x: 0,
                    y: LIFT * Math.sin(Math.PI * weight),
                    z: 0,
                  },
                ),
                bend: AutoMovieEngineVector3.prepareLerp(
                  carried.bend,
                  knee,
                )(weight),
                rotation:
                  carried.rotation === undefined
                    ? interval.planted.rotation
                    : AutoMovieEngineQuaternion.prepareSlerp(
                        carried.rotation,
                        interval.planted.rotation,
                      )(weight),
                planted: held !== undefined,
                contact: interval.offset,
              };
      }
      return { ...posture, limbs };
    },
  };
}

/*
 * Feet and toes needed to read the displayed soles.
 */
const SOLES: readonly AutoMovieHumanoidBone[] = [
  "leftFoot",
  "leftToes",
  "rightFoot",
  "rightToes",
];

/*
 * Seconds a foot takes to reach the ground or leave it (provisional staging).
 */
const PLACE: number = 0.25;

/*
 * How high a foot arcs over the ground as it is placed or lifted, metres
 * (provisional staging).
 */
const LIFT: number = 0.05;

/*
 * One foot's planted interval, in ride seconds.
 */
interface ILow {
  /*
   * The free sole first reaches the floor.
   */
  start: number;

  /*
   * The free sole leaves the floor, out of the interval.
   */
  end: number;

  /*
   * The sole point kept still throughout.
   */
  socket: IAutoMovieMotionHumanFoot.ISocket;

  /*
   * The level foot's ankle and heading for that sole point.
   */
  planted: IAutoMovieMotionHumanFoot.IPlacement;

  /*
   * The fixed sole offset from the planted ankle, in the foot's frame.
   */
  offset: IAutoMovieVector3;

  /*
   * The knee's place over the planted ankle, a thigh ahead along the foot's
   * heading, before the seat's height lifts it.
   */
  knee: IAutoMovieVector3;

  /*
   * The lowest the knee goes, a shank over the planted ankle.
   */
  bottom: number;
}

/*
 * One foot's ground contacts: the part and limb it plants, the seat's socket
 * side, its planted intervals, and the readers of the interval it holds and of
 * the one it is about to take or has just left.
 */
interface ISide {
  part: "leftFoot" | "rightFoot";
  leg: `${AutoMovieHumanSide}Leg`;
  socket: "Left" | "Right";
  lows: ILow[];
  held(t: number): ILow | undefined;
  near(t: number): ILow | undefined;
}
