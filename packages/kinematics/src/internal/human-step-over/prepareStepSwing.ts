import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryTwoBoneReachOperations as Triangle,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanAnkleDorsiflexion } from "@automovie/human";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanEffectorPointLimit,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";
import { supportSocket } from "../human-support/supportSocket";
import type { ITravelLeg } from "../human-travel/ITravelLeg";
import { prepareTravelLeg } from "../human-travel/prepareTravelLeg";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IStepClock } from "./IStepClock";
import type { stepWindows } from "./stepWindows";

export function prepareStepSwing(
  clock: IStepClock, rig: IRig, bones: IAutoMovieResolvedBones, window: Window,
): IAutoMovieResult<ISwing, IAutoMovieCompilerFinding, null> {
  const { side, leave, touch } = window;
  const foot = `${side}Foot` as const;
  const suffix: string = side === "left" ? "Left" : "Right";
  const leg: ITravelLeg | null = prepareTravelLeg(clock, bones, side);
  const ankle = bones[Index[foot]];
  const knee = bones[Index[`${side}LowerLeg`]];
  const hip = bones[Index[`${side}UpperLeg`]];
  const toes = bones[Index[`${side}Toes`]];
  const owner: string = "motion.stepOver";
  if (!leg || !ankle || !knee || !hip)
    return motionFailure(owner, "reach", clock.advance, "a stride within the measured leg span",
      "No standing reach is available for the crossing.", ["props", "advance"]);

  // jrl-walkgen ec75f4e83862 StepOverPlanner.cpp:777-793,1087-1104
  // and tests/TestFootPrintPGInterface.cpp:846-862. Fit the two clearance
  // waypoints to the entire pitched footprint. Positive rotation about +X
  // lowers the toe. No point moves further forward than the flat toe.
  const points: Vector[] = [];
  const limits: Vector[] = [];
  for (const name of ["heel", "ball", "toe"]) {
    const socket: Frame | undefined = supportSocket(
      rig,
      bones,
      foot,
      name + suffix,
    );
    if (!socket)
      return motionFailure(owner, "reference", name + suffix, "a measured sole point",
        "Cannot locate the swing footprint.");
    limits.push(socket.position);
    points.push(Q.rotateVector(ankle.worldRotation, socket.position));
  }
  const depth: number = -Math.min(...points.map((p) => p.y));
  const front: number = Math.max(...points.map((p) => p.z));
  const rear: number = Math.min(...points.map((p) => p.z));
  const origin: Vector = ankle.worldPosition;
  const tolerance: number = Tolerance.FILM_SITE;
  if (!(depth > 0 && front > 0 && rear < 0 && points.every((p) => p.y <= 0) &&
      Math.abs(origin.y - depth) <= tolerance))
    return motionFailure(owner, "base", foot, "a level entered foot on the ground",
      "The measured footprint does not span the ankle on the entered floor.");

  // The rear corner's backward excursion is bounded by its radius for
  // every pitch. Reserve the same site error allowed to the final fit.
  const approach: number = clock.near - origin.z - front - tolerance;
  const departure: number = clock.far - origin.z +
    Math.hypot(rear, depth) +
    tolerance;
  if (!(0 < approach && approach < departure && departure < clock.advance))
    return motionFailure(owner, "reach", foot, "room to lift before the edge and lower after the far face",
      "The sole envelope overlaps the obstacle at a support change.", ["props", "advance"]);

  // Cheetah-Software c71c5a13 common/src/Controllers/FootSwingTrajectory.cpp:17-36
  // and common/test/test_footswing.cpp:8-69. Invert the monotone horizontal
  // cubic 3u² - 2u³ to place the two vertical stops at the slab boundaries.
  function time(distance: number): number {
    const u: number = 0.5 +
      Math.sin(Math.asin(2 * (distance / clock.advance) - 1) / 3);
    return leave + u * (touch - leave);
  }
  const up: number = time(approach);
  const down: number = time(departure);
  if (!(leave < up && up < down && down < touch))
    return motionFailure(owner, "timing", foot, "distinct swing waypoints",
      "The film clock collapses a clearance interval.", ["props", "times"]);

  // At the crest the lowest possible sole ordinate is minus the toe
  // radius. Estimate the forward shank lean at that height by the two-link
  // cosine law (ozz-animation 744eb9d9 ik_two_bone_job.cc:164-220,
  // ik_two_bone_job_tests.cc:264-365). Pitch the foot to spare unloaded
  // dorsiflexion, stopping when the foremost corner points straight down.
  const radius: number = Math.hypot(depth, front);
  const clearance: number = clock.height + clock.clearance + tolerance;
  const high: number = clearance + radius - origin.y;
  const vertical: number = leg.vertical - leg.dropLimit - high;
  const fore: number = leg.fore - (side === clock.lead ? 0 : clock.advance / 2);
  const distance: number = Math.hypot(vertical, fore);
  const lower: number = V.distance(knee.worldPosition, origin);
  const upper: number = V.distance(hip.worldPosition, knee.worldPosition);
  if (!(vertical > leg.minimum && distance <= upper + lower))
    return motionFailure(owner, "reach", high, "a clearance within the folded leg span",
      "The hip cannot accommodate the raised sole.", ["props", "obstacle"]);
  // Reverse the links to measure the angle at the ankle.
  const atAnkle: number = Triangle.prepareSolveTwoBoneIK(lower, upper)(
    distance,
  ).lift;
  const lean: number = atAnkle * Q.DEG2RAD - Math.atan2(fore, vertical);
  const pitch: number = Math.min(
    Math.atan2(front, depth),
    Math.max(0, lean - AutoMovieHumanAnkleDorsiflexion.unloaded * Q.DEG2RAD),
  );
  const turn: ReturnType<typeof Q.prepareAxisAngle> = Q.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  });
  const rest: Frame["rotation"] = ankle.worldRotation;
  const flat: Frame["rotation"] = Q.multiply(clock.entry.rotation, rest);
  const raised: Frame["rotation"] = Q.multiply(
    clock.entry.rotation,
    Q.multiply(turn(pitch / Q.DEG2RAD), rest),
  );
  function rotation(fraction: number): Frame["rotation"] {
    if (fraction === 0) return flat;
    if (fraction === 1) return raised;
    return Q.multiply(
      clock.entry.rotation,
      Q.multiply(turn(pitch * fraction / Q.DEG2RAD), rest),
    );
  }

  const forward: ReturnType<typeof poseCurve> = poseCurve([
    { second: leave, value: 0 },
    { second: touch, value: clock.advance },
  ]);
  const rise: ReturnType<typeof poseCurve> = poseCurve([
    { second: leave, value: 0 },
    { second: up, value: 1, stop: true },
    { second: down, value: 1, stop: true },
    { second: touch, value: 0 },
  ]);
  // sin(q) <= q and cos(q) <= 1. This linear ankle rise keeps even the
  // front corner above the floor as pitch starts. The radius covers every
  // attitude while the foot traverses the full depth of the obstacle.
  const lift: number = Math.max(high, front * pitch);
  const speed: number = Math.hypot(forward.speed, rise.speed * lift);
  const spin: number = rise.speed * pitch;
  if (!(speed <= Number.MAX_VALUE && spin <= Number.MAX_VALUE))
    return motionFailure(owner, "range", foot, "representable sole velocities",
      "The swing is too short for the requested displacement.");
  const contact: Vector = limits[points.findIndex((p) => p.y === -depth)]!;
  const landing: Vector = Rigid.preparePoint({ position: V.add(clock.exit.position, leg.ankle),
    rotation: rotation(0) })(contact);
  return {
    success: true,
    value: {
      leg,
      window,
      forward,
      rise,
      rotation,
      landing,
      contact,
      speed,
      spin,
      lift,
      limits: limits.map((point) => ({ contact: point, bound: tolerance })),
      toeRadius: toes ? V.distance(origin, toes.worldPosition) : null,
      knots: [leave, up, down, touch],
    },
  };
}

type Window = NonNullable<ReturnType<typeof stepWindows>>["lead"];

interface ISwing {
  readonly leg: ITravelLeg;
  readonly window: Window;
  readonly knots: readonly number[];
  readonly landing: Vector;
  readonly contact: Vector;
  readonly limits: readonly IAutoMovieHumanEffectorPointLimit[];
  readonly lift: number;
  readonly speed: number;
  readonly spin: number;
  readonly toeRadius: number | null;
  readonly forward: ReturnType<typeof poseCurve>;
  readonly rise: ReturnType<typeof poseCurve>;
  readonly rotation: (fraction: number) => Frame["rotation"];
}
