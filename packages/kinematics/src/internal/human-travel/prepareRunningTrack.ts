import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
  AutoMovieHumanSide as Side,
} from "@automovie/interface";

import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import { motionFailure } from "../motion/motionFailure";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelEntry } from "./ITravelEntry";
import type { ITravelLeg } from "./ITravelLeg";
import type { ITravelPose } from "./ITravelPose";
import type { ITravelTrack } from "./ITravelTrack";
import { runningDistance } from "./runningDistance";

// Spring-mass stance (Blickhan, 1989) joined to projectile flight. The
// quadratic compression matches the launch and arrival vertical velocities.
export function prepareRunningTrack(
  clock: ITravelClock, legs: Record<Side, ITravelLeg>, duty: number, entryPose?: ITravelEntry,
): IAutoMovieResult<ITravelTrack, Registry.IRelative<string>, null> {
  const { entry, exit, advance, period, lift, footfalls } = clock;
  const last = footfalls.length - 1;
  const deltaY = exit.position.y - entry.position.y;
  const forward = {
    x: (exit.position.x - entry.position.x) / (advance * last),
    y: 0,
    z: (exit.position.z - entry.position.z) / (advance * last),
  };
  const stance = 2 * duty * period;
  const flight = period - stance;
  const launch = Gravity.STANDARD * flight / 2;
  // When stepping off/onto a low floor mat (deltaY !== 0), exact ballistic flight
  // on stride 0 bridges entry.y - drop to exit.y - drop with C^1 continuity.
  const launch0 = deltaY === 0 ? launch : launch + deltaY / flight;
  const landing0 = launch0 - Gravity.STANDARD * flight;
  const speed = advance / period;
  const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  // Invert the same recovery polynomial used by each foot. The first
  // departure and final landing ease twice to meet the stationary knee.
  function inverse(s: number): number {
    return 0.5 - Math.sin(Math.asin(1 - 2 * s) / 3);
  }
  const wait = inverse(FOOT_BEARING / lift) / 2;
  const startWait = inverse(2 * wait) / 2;
  const closeWait = inverse(2 * FOOT_BEARING / lift) / 2;
  const endWait = inverse(2 * closeWait) / 2;
  // Reserve the ballistic rise as vertical knee compliance at toe-off.
  // Locking the knee at maximum reach makes its angular speed singular.
  const drop = launch * flight / 4 + Math.max(0, ...[legs.left, legs.right].map((
    leg,
  ) =>
    leg.vertical - leg.depth(Math.abs(leg.fore) + duty * advance)));
  const maxSink = Math.max(launch, Math.abs(landing0)) * stance / 4;
  // Detects arithmetic overflow in derived running advance speed.
  if (
    lift <= 2 * FOOT_BEARING ||
    MathOps.overflowsBinary64(speed) ||
    flight <= 0 ||
    ![legs.left, legs.right].every((leg) => leg.vertical - drop - maxSink - lift > leg.minimum)
  )
    return motionFailure("motion.travel", "reach", advance, "a feasible bound on stance and recovery",
      "The measured legs do not span the running stride.");
  const enteredRootOffset = entryPose
    ? V.subtract(entryPose.root.position, entry.position)
    : undefined;
  const enteredRootSlerp = entryPose
    ? Q.prepareSlerp(entryPose.root.rotation, entry.rotation)
    : undefined;
  const enteredFootSlerp = entryPose
    ? {
        left: Q.prepareSlerp(entryPose.ankles.left.rotation, entry.rotation),
        right: Q.prepareSlerp(entryPose.ankles.right.rotation, entry.rotation),
      }
    : undefined;
  const enteredJoints = entryPose?.joints.filter((j) => !/Leg|Foot|Toes/.test(j.bone)) ??
    [];
  const paths = footfalls.map(({ point, side, leave, time }, i) => {
    const from = i < 2 && entryPose
      ? entryPose.ankles[side].position
      : V.add(
          i < 2 ? entry.position : footfalls[i - 2]!.point,
          legs[side].ankle,
        );
    const to = V.add(point, legs[side].ankle);
    const fromWait = !i ? startWait : i === last ? closeWait : wait;
    const toWait = i === last ? endWait : wait;
    return {
      from,
      delta: V.subtract(to, from),
      fromWait,
      scale: 1 / (1 - fromWait - toWait),
      time,
      leave,
      side,
      duration: time - leave,
    };
  });
  function at(elapsed: number): ITravelPose {
    const t = Math.min(clock.seconds, Math.max(0, elapsed));
    let i = Math.min(last, Math.floor(t / period));
    if (i && t < footfalls[i - 1]!.time) --i;
    else if (i < last && t >= footfalls[i]!.time) ++i;
    const local = t - i * period;
    const distance = runningDistance(clock, duty, i, t);
    let velocity = speed;
    let height: number, vertical: number;
    const baseY = i === 0 ? entry.position.y : exit.position.y;
    if (local > stance && i < last) {
      const dt = local - stance;
      const v0 = i === 0 ? launch0 : launch;
      height = -drop + dt * (v0 - Gravity.STANDARD * dt / 2);
      vertical = v0 - Gravity.STANDARD * dt;
    } else if (!i || i === last) {
      // Accelerate from rest and reverse the same curve to stop. The
      // extra Hermite term meets the vertical speed at the flight seam.
      const u = Math.min(1, (!i ? local : clock.seconds - t) / stance);
      const direction = !i ? 1 : -1;
      const cube = u * u * u;
      velocity = speed * Unit.smoothstep(u);
      const v0 = !i ? launch0 : launch;
      // Quartic rest contact brings the knee's square-root extension
      // to zero velocity as well as stopping the pelvis.
      height = cube * u * (v0 * stance * (u - 1) - drop * (5 - 4 * u));
      vertical =
        direction * cube * (v0 * (5 * u -
        4) -
        drop * 20 * (1 -
        u) / stance);
    } else if (i === 1 && deltaY !== 0) {
      const u = local / stance;
      height = -drop + stance * u * (1 - u) * ((1 - u) * landing0 - u * launch);
      vertical =
        (1 -
        2 * u) * ((1 -
        u) * landing0 -
        u * launch) + u * (1 -
        u) * (-landing0 -
        launch);
    } else {
      const u = local / stance;
      height = -drop - launch * local * (1 - u);
      vertical = launch * (2 * u - 1);
    }
    const position = V.addScaled(
      { x: entry.position.x, y: baseY, z: entry.position.z },
      forward,
      distance,
    );
    position.y += height;
    let rootRotation = { ...entry.rotation };
    const blendU = entryPose && stance > 0
      ? Math.min(1, Math.max(0, t / stance))
      : 1;
    const blendRem = entryPose ? 1 - Unit.smoothstep(blendU) : 0;
    if (enteredRootOffset && blendRem > 0) {
      position.x += enteredRootOffset.x * blendRem;
      position.y += enteredRootOffset.y * blendRem;
      position.z += enteredRootOffset.z * blendRem;
      rootRotation = enteredRootSlerp!(1 - blendRem);
    }
    function ankle(side: Side, index: number): Goal {
      const leg = legs[side];
      const path = paths[index];
      const planted = !path || t <= path.leave || t >= path.time;
      let point;
      let rotation = { ...entry.rotation };
      if (!path) point = V.add(exit.position, leg.ankle);
      else if (planted) {
        point =
          t >= path.time ? V.add(footfalls[index]!.point, leg.ankle) : { ...path.from };
        if (entryPose && index < 2 && t <= path.leave)
          rotation = { ...entryPose.ankles[side].rotation };
      } else {
        const u = (t - path.leave) / path.duration;
        const s = Math.max(0, Math.min(1, (u - path.fromWait) * path.scale));
        const smooth = Unit.smoothstep(s);
        point = V.addScaled(path.from, path.delta, smooth);
        if (enteredFootSlerp && index < 2)
          rotation = enteredFootSlerp[side](smooth);
        const offset = V.dot(
          V.subtract(point, V.add(position, leg.ankle)),
          forward,
        );
        const minimum = leg.vertical + (position.y -
          (point.y -
          leg.ankle.y)) -
          leg.depth(leg.fore + offset);
        const recovery = Unit.smoothstep(2 * Math.min(u, 1 - u));
        const rest = index === last && u > 0.5 || index === 0 && u < 0.5;
        // The closing foot travels only one advance instead of two.
        const clearance = Math.max(0, minimum) + (index === last ? lift / 2 : lift) *
          (rest ? Unit.smoothstep(recovery) : recovery);
        point.y += clearance;
        const toe = leg.pitch(
          offset,
          leg.vertical + (position.y - (point.y - leg.ankle.y)),
        );
        if (toe) rotation = Q.multiply(rotation, pitch(toe));
      }
      return {
        point,
        bend: V.add(position, leg.pole),
        planted,
        reach: "exact",
        rotation,
        ...(planted && { contact: { x: 0, y: -leg.ankle.y, z: 0 } }),
      };
    }
    const left = ankle("left", paths[i]!.side === "left" ? i : i + 1);
    const right = ankle("right", paths[i]!.side === "right" ? i : i + 1);
    const swing = (clock.armSwing ??
      0) * 15 * V.dot(V.subtract(right.point, left.point), forward) /
      advance;
    const outJoints: ITravelPose["joints"][number][] = swing ? [
      { bone: "leftUpperArm", flexion: swing, abduction: null, twist: null },
      { bone: "rightUpperArm", flexion: -swing, abduction: null, twist: null },
    ] : [];
    if (enteredJoints.length && blendRem > 0) {
      for (const ej of enteredJoints) {
        if (ej.bone === "leftUpperArm" || ej.bone === "rightUpperArm") continue;
        outJoints.push({
          bone: ej.bone,
          flexion: ej.flexion !== null ? ej.flexion * blendRem : null,
          abduction: ej.abduction !== null ? ej.abduction * blendRem : null,
          twist: ej.twist !== null ? ej.twist * blendRem : null,
        });
      }
    }
    return {
      root: { position, rotation: rootRotation },
      velocity: enteredRootOffset && blendRem > 0
        ? null
        : { ...V.scale(forward, velocity), y: vertical },
      angularVelocity: { x: 0, y: 0, z: 0 },
      limbs: { leftLeg: left, rightLeg: right },
      joints: outJoints,
    };
  }
  return {
    success: true,
    value: {
      at,
      footfalls: footfalls.map(({ time, point, side }) => {
        const ankle = legs[side].ankle;
        return {
          time,
          side,
          point: { x: point.x + ankle.x, y: point.y, z: point.z + ankle.z },
          velocity: { x: 0, y: 0, z: 0 },
        };
      }),
    },
  };
}
