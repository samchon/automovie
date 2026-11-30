import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanEffectorPointLimit,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanGrasp } from "../../handling/internal/HumanGrasp";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanArmAngles } from "./AutoMovieMotionHumanArmAngles";
import { AutoMovieMotionHumanArmPlanned } from "./AutoMovieMotionHumanArmPlanned";
import { AutoMovieMotionHumanArmPlayed } from "./AutoMovieMotionHumanArmPlayed";

/*
 * Prepare the steady shared carry in CORE4D (Liu et al. 2024, §3.4 and appendix
 * D.1, https://arxiv.org/abs/2406.19353). Two distinct hands keep their own
 * contacts during one authored rigid-object motion. The prop's path drives both
 * arms; stance, travel and the entry/exit poses are authored. A model may
 * explicitly declare rigid geometry even if its adapter exposes a pose reader.
 * Both grips cover the entire interval. Independent arm planning does not
 * certify clearance between performers or with the environment.
 * Parameter input: The prop, the carriers and their common film interval.
 * Returns: The tracked prop and two prepared posture readers, in carrier order.
 * For invalid times, conflicting prop ownership, missing
 * or coincident sites, or a prop or hand starting outside its grip bounds.
 * If the existing arm planner cannot meet either
 * carrier's grip.
 */
export function motionHumanSharedCarry(
  input: IAutoMovieMotionHumanSharedCarry.IInput,
): IAutoMovieMotionHumanSharedCarry.IPrepared {
  const {
    prop,
    carriers: [first, second],
    from,
    to,
  }: IAutoMovieMotionHumanSharedCarry.IInput = input;
  const duration: number = to - from;
  if (from < 0 || duration <= 0 || duration > MAX_DURATION)
    throw new RangeError(
      `Shared carry needs a film interval from 0 to ${MAX_DURATION} s in length, excluding zero.`,
    );
  if (
    prop.fixed === true ||
    prop.worn !== undefined ||
    prop.mounted !== undefined ||
    prop.motion !== undefined ||
    prop.point !== undefined ||
    prop.soft !== undefined ||
    (prop.hasArticulations ?? prop.articulate !== undefined) ||
    (prop.tracks?.length ?? 0) > 0
  )
    throw new RangeError(
      `Shared carry needs an available rigid prop: ${prop.subject}.`,
    );
  const firstPoint: IAutoMovieVector3 | undefined =
    prop.points[first.site]?.point;
  const secondPoint: IAutoMovieVector3 | undefined =
    prop.points[second.site]?.point;
  if (
    first.performer.subject === second.performer.subject ||
    firstPoint === undefined ||
    secondPoint === undefined ||
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(firstPoint, secondPoint),
    ) <= 0
  )
    throw new RangeError(
      "Shared carry needs distinct performers and distinct authored grip points.",
    );

  const path: IAutoMovieMotionHumanSharedCarry.IInput["path"] = input.path;
  const start: IAutoMovieRigidTransform = path(from);
  if (
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(prop.frame.position, start.position),
    ) > 1e-9 ||
    AutoMovieEngineQuaternion.angle(prop.frame.rotation, start.rotation) > 1e-9
  )
    throw new RangeError(
      `Shared carry must start at the authored frame of ${prop.subject}.`,
    );
  const end: IAutoMovieRigidTransform = path(to);
  const motion: NonNullable<IAutoMovieMotionHumanProp["motion"]> = (
    seconds: number,
  ): IAutoMovieRigidTransform =>
    seconds <= from ? start : seconds >= to ? end : path(seconds);
  return {
    prop: { ...prop, motion },
    postures: [
      prepareCarrier(first, firstPoint, from, to, motion, prop),
      prepareCarrier(second, secondPoint, from, to, motion, prop),
    ],
  };
}

/*
 * Prepare a single arm on the shared path, then write its solved joints over
 * the supplied base.
 */
function prepareCarrier(
  carrier: IAutoMovieMotionHumanSharedCarry.ICarrier,
  point: IAutoMovieVector3,
  from: number,
  to: number,
  motion: NonNullable<IAutoMovieMotionHumanProp["motion"]>,
  prop: IAutoMovieMotionHumanProp,
): IAutoMovieMotionHumanSharedCarry.ICarrier["posture"] {
  const {
    side,
    performer: { body },
    posture,
    rotation,
  }: IAutoMovieMotionHumanSharedCarry.ICarrier = carrier;
  const duration: number = to - from;
  function filmSecond(seconds: number): number {
    return seconds <= 0
      ? from
      : seconds >= duration
        ? to
        : Math.min(to, from + seconds);
  }
  const bounds: IAutoMovieMotionHumanArmPlanned.ISpan = {
    start: 0,
    ready: 0,
    relax: duration,
    end: duration,
  };
  const initialRoot: IAutoMovieMotionHumanPosture = posture(from);
  const initial: IAutoMoviePose = resolveHumanPosture(body, initialRoot);
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = poseBones(
    body,
    initial,
  );
  const rest: IAutoMovieMotionHumanArmAngles.IAngles =
    AutoMovieMotionHumanArmAngles.angles(initial, side);
  const elbow: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    bones.get(`${side}LowerArm`)!.worldPosition,
    initialRoot.root,
  );
  const socket: ReturnType<typeof HumanHand.offset> = HumanHand.offset(
    body,
    side,
    "grip",
  );
  // The hand holds its handle: its contact and probes are kept within the
  // planner's own feasibility tolerance (`HumanArmTrajectoryTerms`), not the
  // 10 mm of pressed skin the audits read a tangle by, which lets the pads
  // slide off a rail.
  const tolerance: number = HumanArmTrajectoryTerms.TOLERANCE / 1000;

  // The handle is a round rail the grip wraps alike at any roll: the hand is
  // held in every turn but its roll about the rail
  // (`IAutoMovieHumanLimbGoal.freedom`, a cylinder's), which keeps the pads on
  // it while the wrist, closed near its range, follows the carton's rise. The
  // axis is the rail's own, carried into the hand's frame as the carrier
  // closed on it, not the socket's forward: the carrier's grasp gave way off
  // its asked turn, so the rail lies off that forward in the closed hand. The
  // hand turns about the rail itself, so the contact it turns about is the
  // rail's axis point nearest the grip socket, in the prop's frame (`site`)
  // and the hand's (`contact`): a contact off the axis would swing the hand
  // round a line beside the rail and lift the pads off it.
  const start: IAutoMovieRigidTransform = motion(from);
  const unstart: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    start.rotation,
  );
  const rail: IAutoMovieMotionHumanGrasp.ITarget = HumanGrasp.at(
    prop,
    carrier.site,
    start,
  );
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(unstart, rail.axis),
  );
  const centre: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    unstart,
    AutoMovieEngineVector3.subtract(rail.point, start.position),
  );
  const site: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    centre,
    along,
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(point, centre),
      along,
    ),
  );
  const contact: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    socket.point,
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(rotation),
      AutoMovieEngineVector3.subtract(site, point),
    ),
  );
  const roll: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(rotation),
      along,
    ),
  );
  // The contact and a point along the rail's axis bound the hand's place and
  // the rail's line through it; both lie on the free axis, so the roll moves
  // neither.
  const probes: readonly IAutoMovieVector3[] = [
    contact,
    AutoMovieEngineVector3.add(
      contact,
      AutoMovieEngineVector3.scale(roll, AutoMovieEngineVector3.length(contact)),
    ),
  ];
  const limits: IAutoMovieHumanEffectorPointLimit[] = probes.map(
    (probe: IAutoMovieVector3): IAutoMovieHumanEffectorPointLimit => ({
      contact: probe,
      bound: tolerance,
    }),
  );
  function goal(
    base: IAutoMovieMotionHumanPosture,
    seconds: number,
  ): IAutoMovieHumanLimbGoal {
    const frame: IAutoMovieRigidTransform = motion(filmSecond(seconds));
    const hand: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      frame.rotation,
      rotation,
    );
    const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, site),
    );
    return {
      bend: AutoMovieEngineVector3.add(base.root, elbow),
      point: AutoMovieEngineVector3.subtract(
        at,
        AutoMovieEngineQuaternion.rotateVector(hand, contact),
      ),
      rotation: hand,
      freedom: { type: "cylinder", axis: roll },
      contact,
      limits,
    };
  }

  // The arm planner fixes its first configuration to the supplied entry.
  const entry: IAutoMovieHumanLimbGoal = goal(initialRoot, 0);
  const wrist: IAutoMovieResolvedBone = bones.get(`${side}Hand`)!;
  for (const probe of [contact, ...probes]) {
    const observed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      wrist.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(wrist.worldRotation, probe),
    );
    const expected: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      entry.point,
      AutoMovieEngineQuaternion.rotateVector(entry.rotation!, probe),
    );
    if (
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(observed, expected),
      ) > tolerance
    )
      throw new RangeError(
        `${carrier.performer.subject} must already grip ${carrier.site} at the shared carry's start.`,
      );
  }

  const arm: IAutoMovieMotionHumanArmTrajectory.Played =
    AutoMovieMotionHumanArmPlanned.planned(
      body,
      bounds,
      [
        {
          side,
          rest,
          weight: (): number => 1,
          goal,
          disc: tolerance,
        },
      ],
      (seconds: number): IAutoMovieMotionHumanPosture =>
        posture(filmSecond(seconds)),
    ).get(side)!;

  return (seconds: number): IAutoMovieMotionHumanPosture => {
    if (seconds < from || seconds > to)
      throw new RangeError(
        `Shared carry posture is only available from ${from} to ${to} s.`,
      );
    // The planned arm, its hand's fingers as the plan plays them
    // (`AutoMovieMotionHumanArmPlayed.written`).
    const on: IAutoMovieMotionHumanArmTrajectory.IPlayed = arm(seconds - from);
    return AutoMovieMotionHumanArmPlayed.written(
      posture(seconds),
      side,
      on,
      on.digits,
    );
  };
}

/*
 * Draft planning budget, in seconds, limiting each arm to five seconds of
 * trajectory refinement.
 */
const MAX_DURATION: number = 5;
