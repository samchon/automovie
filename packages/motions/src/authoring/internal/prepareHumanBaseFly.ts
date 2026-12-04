import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportFrame } from "../../carrier/internal/HumanSupportFrame";
import { STAND_DROP } from "../../internal/locomotion/STAND_DROP";
import { prepareStandPosture } from "../../internal/locomotion/prepareStandPosture";
import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { polynomialThroughReads } from "../../internal/prepared-tracks/polynomialThroughReads";
import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedRotation } from "../../internal/prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../../internal/prepared-track-sampling/prepareReadPreparedVector";
import { humanFrameTurn } from "../../internal/reference-frames/humanFrameTurn";
import { humanPostureHeading } from "../../internal/body-kinematics/humanPostureHeading";
import {
  REACTION_FOOT_FADE,
} from "../../internal/human-reaction/wire-flight/reaction-feet/REACTION_FOOT_FADE";
import {
  prepareReactionHeldFeet,
} from "../../internal/human-reaction/wire-flight/reaction-feet/prepareReactionHeldFeet";
import {
  prepareWireFlightRoute,
} from "../../internal/human-reaction/wire-flight/prepareWireFlightRoute";
import {
  WIRE_FLIGHT_LIFT,
} from "../../internal/human-reaction/wire-flight/wire-flight/WIRE_FLIGHT_LIFT";
import {
  wrapReactionDegrees,
} from "../../internal/human-reaction/wire-flight/wrapReactionDegrees";

/*
 * The legacy wire flight's distance clock and foot rocker, prepared as a root
 * curve and limb keys. The body rides the authored line; only the feet use
 * fitted keys while taking off or landing.
 */
export function prepareHumanBaseFly<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IFly<Instant>,
  entered: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry } = context;
  const { phases, route, land } = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  const duration: number = end - start;
  if (!(0 <= start && start < end && end <= phases.end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: end,
      reason: "the flight must have a positive window within the action",
      fix: "put the flight's start before its end within the phases",
    });
  if (route.length < 2)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "route",
      value: route.length,
      reason: "the route needs at least two points",
      fix: "give the root's start and end points",
    });
  const first: IAutoMovieVector3 = route[0]!;
  const last: IAutoMovieVector3 = route.at(-1)!;
  const grounded: boolean = entry.feet.left.planted && entry.feet.right.planted;
  const release: number = grounded ? start + WIRE_FLIGHT_LIFT * duration : start;
  const arrival: number = land ? end - WIRE_FLIGHT_LIFT * duration : end;
  const travel: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    last,
    first,
  );
  const yaw: number = entry.posture.yaw;
  const along: number =
    Math.hypot(travel.x, travel.z) > 1e-6
      ? wrapReactionDegrees(
          (Math.atan2(travel.x, travel.z) * 180) / Math.PI - yaw,
        )
      : 0;
  const turn: number =
    Math.abs(along) > 90 ? wrapReactionDegrees(along - 180) : along;
  const stance: IAutoMovieMotionHumanPosture | undefined = land
    ? prepareStandPosture(body)({ x: last.x, y: 0, z: last.z }, yaw + turn)
    : undefined;
  if (stance !== undefined && Math.abs(last.y - stance.root.y) > STAND_DROP)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "land",
      value: last.y,
      reason: "the route ends away from standing height",
      fix: "end the route at standing height or omit land",
    });
  const initial: IAutoMovieQuaternion =
    entry.pose.root?.rotation ?? humanPostureHeading(entry.posture);
  const heading: IAutoMovieQuaternion = humanFrameTurn(yaw + turn);
  const facing: AutoMovieEngineMotionKeyCurve.IRotationKey[] = [
    { type: "stop", time: release, value: initial },
    { type: "stop", time: start + 0.25 * duration, value: heading },
  ];
  const position: IAutoMovieMotionHumanPreparedCurve = prepareRoute(
    route,
    start,
    arrival,
  );
  const rotation: IAutoMovieMotionHumanPreparedCurve =
    prepareHumanCurve({ type: "rotation", keys: facing });
  const root: (time: number) => IAutoMovieVector3 =
    prepareReadPreparedVector(position);
  const orientation: (time: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(rotation);
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [
    ...entered.tracks.flatMap((track): IAutoMovieMotionHumanPreparedTrack[] =>
      track.type !== "root"
        ? [track]
        : start === 0
          ? []
          : [{ ...track, end: start }],
    ),
    { type: "root", start, end: phases.end, position, rotation },
  ];
  const contacts: IAutoMovieMotionHumanPreparedContact[] =
    start === 0
      ? []
      : entered.contacts.map((contact) => ({
          ...contact,
          end: start / phases.end,
        }));
  const split: number = (release + arrival) / 2;
  if (grounded || stance !== undefined) {
    const feet = body.poseResolution.prepareBones([
      "leftFoot",
      "rightFoot",
      "leftLowerLeg",
      "rightLowerLeg",
    ]);
    const at = (time: number): IAutoMoviePose => ({
      ...entry.pose,
      root: {
        translation: root(time),
        rotation: orientation(time),
        scale: entry.pose.root?.scale ?? { x: 1, y: 1, z: 1 },
      },
    });
    function free(time: number): Record<AutoMovieHumanSide, IHumanLimbKey> {
      const pose: IAutoMoviePose = at(time);
      const bones = feet.map(pose);
      function key(side: AutoMovieHumanSide): IHumanLimbKey {
        const foot = bones[AutoMovieEngineBoneIndex[`${side}Foot`]]!;
        return {
          type: "stop",
          time,
          pose,
          goal: {
            point: foot.worldPosition,
            rotation: foot.worldRotation,
            bend: bones[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!.worldPosition,
          },
        };
      }
      return { left: key("left"), right: key("right") };
    }
    function leg(
      side: AutoMovieHumanSide,
      start: number,
      end: number,
      keys: readonly IHumanLimbKey[],
    ): IAutoMovieMotionHumanPreparedTrack {
      return prepareHumanLimbTrack({
        body,
        limb: `${side}Leg`,
        command: "AutoMovieMotionHumanBase.fly",
        ...(context.work === undefined ? {} : { work: context.work }),
        start,
        end,
        keys,
      });
    }
    if (grounded) {
      const lift = prepareReactionHeldFeet(
        {
          end,
          events: [],
          contacts: [],
          posture: (time: number): IAutoMovieMotionHumanPosture => ({
            ...entry.posture,
            root: root(time),
            limbs: {},
          }),
        },
        entry,
        body,
        release,
        0.5 * body.measure.hipHeight,
        true,
      ).posture;
      const clear: number = Math.min(split, release + REACTION_FOOT_FADE);
      const airborne = free(clear);
      const keys = [start, (start + release) / 2, release].map((time) => ({
        time,
        posture: lift(time),
        pose: at(time),
      }));
      for (const side of SIDES) {
        const toes = `${side}Toes` as const;
        tracks.push(leg(side, start, clear, [
          ...keys.map(({ time, posture, pose }, index): IHumanLimbKey => {
            const goal = posture.limbs[`${side}Leg`]!;
            return {
              type: index === 0 ? "stop" : "pass",
              time,
              pose,
              goal: { ...goal, rotation: goal.rotation! },
            };
          }),
          airborne[side],
        ]));
        const enteredToes = entry.pose.joints.find(({ bone }) => bone === toes);
        if (keys.some(({ posture }) => (posture.joints[toes]?.[0] ?? 0) !== (enteredToes?.flexion ?? 0)))
          tracks.push(prepareHumanJointTrack({
            start,
            end: clear,
            bone: toes,
            blend: "replace",
            angles: [
              ...keys.map(({ time, posture }, index): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
                type: index === 0 ? "stop" : "pass",
                time,
                value: {
                  x: posture.joints[toes]?.[0] ?? 0,
                  y: enteredToes?.abduction ?? 0,
                  z: enteredToes?.twist ?? 0,
                },
              })),
              {
                type: "stop",
                time: clear,
                value: {
                  x: enteredToes?.flexion ?? 0,
                  y: enteredToes?.abduction ?? 0,
                  z: enteredToes?.twist ?? 0,
                },
              },
            ],
          }));
        const part = `${side}Foot` as const;
        contacts.push({
          part,
          kind: "plant",
          start: start / phases.end,
          end: release / phases.end,
          support: HumanSupportFrame.contact(context, part),
          socket: "ball",
        });
      }
    }
    if (stance !== undefined) {
      const shift: IAutoMovieVector3 = {
        x: last.x - stance.root.x,
        y: 0,
        z: last.z - stance.root.z,
      };
      const approach: number = Math.max(split, arrival - REACTION_FOOT_FADE);
      const airborne = free(approach);
      const pose: IAutoMoviePose = at(arrival);
      for (const side of SIDES) {
        const legGoal: IAutoMovieHumanLimbGoal = stance.limbs[`${side}Leg`]!;
        tracks.push(
          leg(side, approach, phases.end, [
            airborne[side],
            {
              type: "stop",
              time: arrival,
              pose,
              goal: {
                ...legGoal,
                point: AutoMovieEngineVector3.add(legGoal.point, shift),
                bend: AutoMovieEngineVector3.add(legGoal.bend, shift),
                rotation: legGoal.rotation!,
              },
            },
          ]),
        );
        contacts.push({
          part: `${side}Foot`,
          kind: "plant",
          start: arrival / phases.end,
          end: 1,
          support: { kind: "ground" },
        });
      }
    }
  }
  return prepareHumanPart({
    ...entered,
    tracks,
    contacts,
    ends: { kind: land ? "standing" : "airborne" },
    events: [
      { name: "takeoff", time: start },
      { name: "release", time: release },
      ...(land ? [{ name: "land", time: arrival }] : []),
      { name: "arrive", time: end },
    ],
  });
}

/*
 * On each straight segment the point is an affine function of arc length.
 * Composing it with the one minimum-jerk clock keeps a quintic on each piece,
 * with boundaries at the inverse clock of each waypoint's distance.
 */
function prepareRoute(
  points: readonly IAutoMovieVector3[],
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedCurve {
  const route = prepareWireFlightRoute(points, "polyline");
  if (route.total === 0)
    return prepareHumanCurve({
      type: "vector",
      keys: [{ type: "stop", time: start, value: points[0]! }],
    });
  const share = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const inverse = AutoMovieEngineMotionSampling.prepareMinimumJerkTime();
  const duration: number = end - start;
  const times: number[] = [...new Set(
    route.lengths.map((distance: number): number =>
      distance === route.total ? end : start + duration * inverse(distance / route.total),
    ),
  )];
  const coefficients: number[] = [];
  for (let i = 1; i < times.length; ++i) {
    const time: number = times[i - 1]!;
    const span: number = times[i]! - time;
    const reads: IAutoMovieVector3[] = [];
    for (let k = 0; k <= 5; ++k)
      reads.push(route.at(route.total * share((time - start + (k * span) / 5) / duration)));
    for (const component of ["x", "y", "z"] as const)
      coefficients.push(...polynomialThroughReads(reads.map((read) => read[component]), span));
  }
  return { times, width: 3, degree: 5, coefficients };
}

const SIDES = ["left", "right"] as const;
