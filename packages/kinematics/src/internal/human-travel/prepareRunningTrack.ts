import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide as Side,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieResult,
} from "@automovie/interface";

import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import { motionFailure } from "../motion/motionFailure";
import type { ITravelClock } from "./ITravelClock";
import type { ITravelLeg } from "./ITravelLeg";
import type { ITravelPose } from "./ITravelPose";
import type { ITravelTrack } from "./ITravelTrack";

// Spring-mass stance (Blickhan, 1989) joined to projectile flight. The
// quadratic compression matches the launch and arrival vertical velocities.
export function prepareRunningTrack(
  clock: ITravelClock, legs: Record<Side, ITravelLeg>, duty: number,
): IAutoMovieResult<ITravelTrack, Registry.IRelative<string>, null> {
  const { entry, exit, advance, period, lift, footfalls } = clock;
  const last = footfalls.length - 1;
  const forward = V.scale(V.subtract(exit.position, entry.position), 1 / (advance * last));
  const stance = 2 * duty * period;
  const flight = period - stance;
  const launch = Gravity.STANDARD * flight / 2;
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
  const drop = launch * flight / 4 + Math.max(0, ...[legs.left, legs.right].map((leg) =>
    leg.vertical - leg.depth(Math.abs(leg.fore) + duty * advance)));
  if (!(lift > 2 * FOOT_BEARING && speed <= Number.MAX_VALUE && flight > 0 &&
      [legs.left, legs.right].every((leg) => leg.vertical - drop - launch * stance / 4 - lift > leg.minimum)))
    return motionFailure("motion.travel", "reach", advance, "a feasible bound on stance and recovery",
      "The measured legs do not span the running stride.");
  const paths = footfalls.map(({ point, side, leave, time }, i) => {
    const start = i < 2 ? entry.position : footfalls[i - 2]!.point;
    const fromWait = !i ? startWait : i === last ? closeWait : wait;
    const toWait = i === last ? endWait : wait;
    return { from: V.add(start, legs[side].ankle), delta: V.subtract(point, start),
      fromWait, scale: 1 / (1 - fromWait - toWait),
      time, leave, side, duration: time - leave };
  });
  function at(elapsed: number): ITravelPose {
    const t = Math.min(clock.seconds, Math.max(0, elapsed));
    let i = Math.min(last, Math.floor(t / period));
    if (i && t < footfalls[i - 1]!.time) --i;
    else if (i < last && t >= footfalls[i]!.time) ++i;
    const local = t - i * period;
    let distance = (i - duty) * advance + speed * local;
    let velocity = speed;
    let height: number, vertical: number;
    if (local > stance && i < last) {
      const dt = local - stance;
      height = -drop + dt * (launch - Gravity.STANDARD * dt / 2);
      vertical = launch - Gravity.STANDARD * dt;
    } else if (!i || i === last) {
      // Accelerate from rest and reverse the same curve to stop. The
      // extra Hermite term meets the vertical speed at the flight seam.
      const u = Math.min(1, (!i ? local : clock.seconds - t) / stance);
      const direction = !i ? 1 : -1;
      const cube = u * u * u;
      distance = (!i ? 0 : last * advance) + direction * duty * advance * cube * (2 - u);
      velocity = speed * u * u * (3 - 2 * u);
      // Quartic rest contact brings the knee's square-root extension
      // to zero velocity as well as stopping the pelvis.
      height = cube * u * (launch * stance * (u - 1) - drop * (5 - 4 * u));
      vertical = direction * cube * (launch * (5 * u - 4) - drop * 20 * (1 - u) / stance);
    } else {
      const u = local / stance;
      height = -drop - launch * local * (1 - u);
      vertical = launch * (2 * u - 1);
    }
    const position = V.addScaled(entry.position, forward, distance);
    position.y += height;
    function ankle(side: Side, index: number): Goal {
      const leg = legs[side];
      const path = paths[index];
      const planted = !path || t <= path.leave || t >= path.time;
      let point;
      let rotation = { ...entry.rotation };
      if (!path) point = V.add(exit.position, leg.ankle);
      else if (planted) point = t >= path.time ? V.add(footfalls[index]!.point, leg.ankle) : { ...path.from };
      else {
        const u = (t - path.leave) / path.duration;
        const s = Math.max(0, Math.min(1, (u - path.fromWait) * path.scale));
        point = V.addScaled(path.from, path.delta, Unit.smoothstep(s));
        const offset = V.dot(V.subtract(point, V.add(position, leg.ankle)), forward);
        const minimum = leg.vertical + height - leg.depth(leg.fore + offset);
        const recovery = Unit.smoothstep(2 * Math.min(u, 1 - u));
        const rest = index === last && u > 0.5 || index === 0 && u < 0.5;
        // The closing foot travels only one advance instead of two.
        const clearance = Math.max(0, minimum) + (index === last ? lift / 2 : lift) *
          (rest ? Unit.smoothstep(recovery) : recovery);
        point.y += clearance;
        const toe = leg.pitch(offset, leg.vertical + height - clearance);
        if (toe) rotation = Q.multiply(entry.rotation, pitch(toe));
      }
      return { point, bend: V.add(position, leg.pole), planted, reach: "exact", rotation,
        ...(planted && { contact: { x: 0, y: -leg.ankle.y, z: 0 } }) };
    }
    const left = ankle("left", paths[i]!.side === "left" ? i : i + 1);
    const right = ankle("right", paths[i]!.side === "right" ? i : i + 1);
    const swing = (clock.armSwing ?? 0) * 15 * V.dot(V.subtract(right.point, left.point), forward) / advance;
    return {
      root: { position, rotation: { ...entry.rotation } },
      velocity: { ...V.scale(forward, velocity), y: vertical },
      angularVelocity: { x: 0, y: 0, z: 0 }, limbs: { leftLeg: left, rightLeg: right },
      joints: swing ? [
        { bone: "leftUpperArm", flexion: swing, abduction: null, twist: null },
        { bone: "rightUpperArm", flexion: -swing, abduction: null, twist: null },
      ] : [],
    };
  }
  return { success: true, value: { at, footfalls: footfalls.map(({ time, point, side }) => {
    const ankle = legs[side].ankle;
    return { time, side, point: { x: point.x + ankle.x, y: point.y, z: point.z + ankle.z },
      velocity: { x: 0, y: 0, z: 0 } };
  }) } };
}
