import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGroupDance,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanDanceFootKey,
  IAutoMovieMotionHumanArmTarget,
} from "@automovie/interface";
import {
  AutoMovieEngineVector3,
  AutoMovieEngineQuaternion,
  AutoMovieEngineBoneIndex,
} from "@automovie/engine";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { GROUP_DANCE_CIRCLE_STEP } from "./GROUP_DANCE_CIRCLE_STEP";
import { GROUP_DANCE_CIRCLE_HAND } from "./GROUP_DANCE_CIRCLE_HAND";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { GROUP_DANCE_CIRCLE_TRAVEL } from "./GROUP_DANCE_CIRCLE_TRAVEL";
import { GROUP_DANCE_CIRCLE_LIFT } from "./GROUP_DANCE_CIRCLE_LIFT";
import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";

/**
 * The circle dance's trajectory.
 * Parameter context: The member's context.
 * Parameter beats: The member's beat clock, its offset already in.
 * Parameter shared: The shared beat clock, without the member's offset.
 * Returns: The trajectory.
 * When the centre or the count is missing, or the
 * neighbours' hands cannot meet.
 */
export function groupDanceCircleTrajectory(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGroupDance.IParams>,
  beats: IAutoMovieMotionHumanDanceBeats,
  shared: IAutoMovieMotionHumanDanceBeats,
): IAutoMovieMotionHumanDanceTrajectory {
  const p: IAutoMovieMotionHumanGroupDance.IParams = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  if (p.centre === undefined || p.members === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "centre",
      value: p.centre ?? null,
      reason: "a circle dance needs its centre and how many dance in it",
      fix: "give centre and members",
    });
  const centre: IAutoMovieVector3 = { ...p.centre, y: 0 };
  const start: IAutoMovieVector3 = {
    x:
      (context.entry.feet.left.ankle.x + context.entry.feet.right.ankle.x) /
      2,
    y: 0,
    z:
      (context.entry.feet.left.ankle.z + context.entry.feet.right.ankle.z) /
      2,
  };
  const radius: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(start, centre),
  );
  const angle0: number = Math.atan2(start.x - centre.x, start.z - centre.z);
  const half: number =
    Math.hypot(
      context.entry.feet.left.ankle.x - context.entry.feet.right.ankle.x,
      context.entry.feet.left.ankle.z - context.entry.feet.right.ankle.z,
    ) / 2;
  const floor: number =
    (context.entry.feet.left.ankle.y + context.entry.feet.right.ankle.y) / 2;
  // Facing the centre, the right hand lies toward the rising angle.
  const sweep: number = (2 * GROUP_DANCE_CIRCLE_STEP * half) / radius;
  const gap: number = (2 * Math.PI) / p.members;

  // The joined hands' point: the chord's midpoint, at both members' height.
  function height(other: string | undefined): number {
    return (
      (GROUP_DANCE_CIRCLE_HAND * body.measure.stature +
        GROUP_DANCE_CIRCLE_HAND *
          (other === undefined
            ? body.measure.stature
            : context.performer(other).body.measure.stature)) /
      2
    );
  }
  const reach: number =
    body.measure.upperArm + body.measure.forearm + body.measure.hand;
  const chord: number = radius * Math.sin(gap / 2);
  const shoulder: number = body.measure.shoulderHalfWidth;
  if (chord - shoulder > reach)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "centre",
      value: radius,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: (reach + shoulder) / Math.sin(gap / 2),
        unit: "m",
      },
      reason: `neighbours ${(2 * chord).toFixed(2)} m apart cannot join hands`,
      fix: "draw the circle tighter or add members",
    });

  const turnAbout: ReturnType<
    typeof AutoMovieEngineQuaternion.prepareAxisAngle
  > = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  // The station's angle on a clock: a step pair a sweep.
  function prepareStation(
    clock: IAutoMovieMotionHumanDanceBeats,
  ): (t: number) => number {
    const first: number = clock.at(1);
    const span: number = 2 * clock.period;
    const whole: number = Math.floor(clock.count / 2);
    return (t: number): number => {
      const u: number = Math.max(0, (t - first) / span);
      const pairs: number = Math.min(whole, u);
      return angle0 + sweep * pairs;
    };
  }
  const sharedStation: (t: number) => number = prepareStation(shared);
  const ownStation: (t: number) => number = prepareStation(beats);
  function place(
    angle: number,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    const out: IAutoMovieVector3 = {
      x: Math.sin(angle),
      y: 0,
      z: Math.cos(angle),
    };
    const yaw: number = (Math.atan2(-out.x, -out.z) * 180) / Math.PI;
    const left: IAutoMovieVector3 = { x: -out.z, y: 0, z: out.x };
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        centre,
        AutoMovieEngineVector3.scale(out, radius),
      ),
      AutoMovieEngineVector3.scale(left, side === "left" ? half : -half),
    );
    return {
      ankle: { ...point, y: floor },
      rotation: HumanFootRotation(yaw, 0),
    };
  }
  const end: number = beats.at(beats.count) + beats.period;
  const travel: number = GROUP_DANCE_CIRCLE_TRAVEL * beats.period;
  // A foot stands from the entry and leaves each place `travel` before the
  // next step lands on the next beat of its side; the last stays to the end.
  function keysOf(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanDanceFootKey[] {
    const steps: number[] = Array.from(
      { length: beats.count },
      (_: unknown, i: number): number => i + 1,
    ).filter((k: number): boolean => (k % 2 === 1 ? "right" : "left") === side);
    const arrivals: { at: number; place: IAutoMovieMotionHumanFoot.IPlacement; clearance: number }[] = [
      {
        at: 0,
        place: { ...context.entry.feet[side] },
        clearance: 0,
      },
      ...steps.map(
        (k: number): {
          at: number;
          place: IAutoMovieMotionHumanFoot.IPlacement;
          clearance: number;
        } => ({
          at: beats.at(k),
          place: place(angle0 + sweep * Math.ceil(k / 2), side),
          clearance: GROUP_DANCE_CIRCLE_LIFT * body.measure.stature,
        }),
      ),
    ];
    return arrivals.map(
      (
        arrival: { at: number; place: IAutoMovieMotionHumanFoot.IPlacement; clearance: number },
        i: number,
      ): IAutoMovieMotionHumanDanceFootKey => ({
        time: arrival.at,
        leave:
          i + 1 < arrivals.length
            ? Math.max(arrival.at, arrivals[i + 1]!.at - travel)
            : end,
        place: arrival.place,
        bears: true,
        clearance: arrival.clearance,
      }),
    );
  }
  const keys: Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanDanceFootKey[]
  > = { left: keysOf("left"), right: keysOf("right") };

  function hand(
    t: number,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanArmTarget.ITarget {
    const angle: number = sharedStation(t);
    const toward: number = side === "right" ? 1 : -1;
    const mid: number = angle + (toward * gap) / 2;
    const point: IAutoMovieVector3 = {
      x: centre.x + radius * Math.cos(gap / 2) * Math.sin(mid),
      y:
        floor -
        body.rest[AutoMovieEngineBoneIndex.leftFoot]!.y +
        height(side === "left" ? p.left : p.right),
      z: centre.z + radius * Math.cos(gap / 2) * Math.cos(mid),
    };
    const yaw: number =
      (Math.atan2(-Math.sin(angle), -Math.cos(angle)) * 180) / Math.PI;
    return {
      surface: "palm",
      shape: "relaxed",
      point,
      rotation: turnAbout(yaw),
      bend: { ...point, y: point.y - 0.3 },
    };
  }
  const arms: IAutoMovieMotionHumanPosture["joints"] = prepareExerciseKeyFrom(
    body,
  )({}, {}).joints;
  return {
    end: end,
    left: keys.left,
    right: keys.right,
    hips: (): IAutoMovieVector3 => entry.root,
    yaw: (t: number): number => {
      const angle: number = ownStation(t);
      return (Math.atan2(-Math.sin(angle), -Math.cos(angle)) * 180) / Math.PI;
    },
    joints: (): IAutoMovieMotionHumanPosture["joints"] => arms,
    hands: (t: number): IAutoMovieMotionHumanDanceTrajectory.IHands => ({
      ...(p.left === undefined ? {} : { left: hand(t, "left") }),
      ...(p.right === undefined ? {} : { right: hand(t, "right") }),
    }),
    holds: [
      ...(p.left === undefined
        ? []
        : [
            {
              side: "left" as const,
              subject: p.left,
              bone: "rightHand" as const,
              start: 0,
              end: 1,
            },
          ]),
      ...(p.right === undefined
        ? []
        : [
            {
              side: "right" as const,
              subject: p.right,
              bone: "leftHand" as const,
              start: 0,
              end: 1,
            },
          ]),
    ],
    instants: [],
  };
}
