import {
  AutoMovieGeometryGravity as Gravity,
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
  const wait = 0.25 - Math.sin(Math.asin(1 - 2 * FOOT_BEARING / lift) / 3) / 2;
  const drop = Math.max(0, ...[legs.left, legs.right].map((leg) =>
    leg.vertical - leg.depth(Math.abs(leg.fore) + duty * advance)));
  if (!(lift > FOOT_BEARING && speed <= Number.MAX_VALUE && flight > 0 &&
      [legs.left, legs.right].every((leg) => leg.vertical - drop - launch * stance / 4 - lift > leg.minimum)))
    return motionFailure("motion.travel", "reach", advance, "a feasible bound on stance and recovery",
      "The measured legs do not span the running stride.");
  const paths = footfalls.map(({ point, side, leave, time }, i) => {
    const start = i < 2 ? entry.position : footfalls[i - 2]!.point;
    return { from: V.add(start, legs[side].ankle), delta: V.subtract(point, start),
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
      distance = (!i ? 0 : last * advance) + direction * duty * advance * u * u;
      velocity = speed * u;
      height = -drop * Unit.smoothstep(u) + launch * stance * u * u * (u - 1);
      vertical = direction * (launch * u * (3 * u - 2) - drop * 6 * u * (1 - u) / stance);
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
      if (!path) point = V.add(exit.position, leg.ankle);
      else if (planted) point = V.add(t >= path.time ? footfalls[index]!.point : path.from,
        t >= path.time ? leg.ankle : { x: 0, y: 0, z: 0 });
      else {
        const u = (t - path.leave) / path.duration;
        const s = Math.max(0, Math.min(1, (u - wait) / (1 - 2 * wait)));
        point = V.addScaled(path.from, path.delta, Unit.smoothstep(s));
        const offset = V.dot(V.subtract(point, V.add(position, leg.ankle)), forward);
        const minimum = leg.vertical + height - leg.depth(leg.fore + offset);
        point.y += Math.max(minimum, lift * Unit.smoothstep(2 * Math.min(u, 1 - u)));
      }
      return { point, bend: V.add(position, leg.pole), planted, reach: "exact",
        ...(planted && { rotation: { ...entry.rotation }, contact: { x: 0, y: -leg.ankle.y, z: 0 } }) };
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
