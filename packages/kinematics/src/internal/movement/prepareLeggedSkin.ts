import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieMotionMovementLeggedPose as Pose,
} from "@automovie/interface";

import type { IStrideClock } from "./IStrideClock";
import { prepareLeggedTarget } from "./prepareLeggedTarget";

export function prepareLeggedSkin(
  { breath, twitches = [] }: Pick<Pose, "breath" | "twitches">,
  start: number,
  end: number,
  root: (time: number) => IAutoMovieRigidTransform,
  read?: Parameters<typeof prepareLeggedTarget>[1],
  clock?: IStrideClock,
): Moved.IBody["skin"] {
  if (!breath && !twitches.length) return undefined;
  const jerk = Sampling.prepareMinimumJerk();
  const touches = twitches.map((
    { start: at, duration, rise, amplitude, offset, at: target },
  ) => {
    if (!(at >= start && at + duration <= end && rise > 0 && rise < duration && amplitude > 0 &&
        Number.isFinite(amplitude + Math.abs(offset.down) + Math.abs(offset.forward))))
      throw new RangeError("Invalid skin slide or touch interval.");
    const frame = root(at);
    const point = prepareLeggedTarget(target, read)(at).position;
    const local = Q.rotateVector(Q.inverse(frame.rotation), V.subtract(point, frame.position));
    const delta = { x: 0, y: -offset.down, z: offset.forward };
    const centre = V.add(local, delta);
    if (!Number.isFinite(V.length(centre)))
      throw new RangeError("Invalid skin touch.");
    return { at, rise, duration, amplitude, centre, delta };
  });
  const rest = breath?.rest;
  const flare = breath?.flare;
  // Lafortuna et al. (1996), as selected by EquineRide.breathe. The
  // steady gait has one breath per stride, fullest at the named landing.
  const coupled = breath?.coupled;
  const stride = clock?.strides[0];
  const landing = stride && coupled?.gaits.includes(stride.gait)
    ? stride.footfalls.find((foot) => foot.effector === coupled.effector)
    : undefined;
  if (coupled && (!(coupled.depth >= 0 && Number.isFinite(coupled.depth)) ||
      (stride && coupled.gaits.includes(stride.gait) && !landing)))
    throw new RangeError("Coupled breathing needs a finite depth and a known landing.");
  if (rest && !(rest.rate > 0 && rest.depth >= 0 && Number.isFinite(rest.rate + rest.depth) &&
      (!flare ||
        (flare.rate > 0 &&
        flare.widen >= 0 &&
        Number.isFinite(flare.rate + flare.widen)))))
    throw new RangeError("Invalid breath depth, rate or nostril widening.");
  // Integrate each linear recovery exactly. The integral of 1-u is u-u²/2.
  let previous: number = -Infinity;
  const efforts = (breath?.efforts ?? []).map((effort) => {
    if (!(effort.start >= previous && effort.duration > 0 && effort.rate > 0 && effort.depth >= 0 &&
        Number.isFinite(effort.start + effort.duration + effort.rate + effort.depth)))
      throw new RangeError("Invalid breathing recovery.");
    previous = effort.start + effort.duration;
    return effort;
  });
  function chest(time: number) {
    if (!breath || !rest) return undefined;
    let rate = rest.rate;
    let depth = rest.depth;
    let count = rest.rate * (time - start);
    if (landing && coupled && clock) {
      rate = 60 / clock.period;
      depth = coupled.depth;
      count = (time - clock.start) / clock.period - landing.touchdown + 0.5;
    } else for (const effort of efforts) {
      if (time < effort.start) break;
      const share = (t: number) => Math.max(
        0,
        Math.min(1, (t - effort.start) / effort.duration),
      );
      const u = share(time);
      const a = share(start);
      count +=
        (effort.rate -
        rest.rate) * effort.duration * (u -
        a) * (1 -
        (u +
        a) / 2);
      rate = rest.rate + (effort.rate - rest.rate) * (1 - u);
      depth = rest.depth + (effort.depth - rest.depth) * (1 - u);
    }
    const wave = (1 - Math.cos(2 * Math.PI * count / 60)) / 2;
    return {
      ribcage: breath.ribcage,
      expansion: wave * depth,
      nostrils: [...(breath.nostrils ?? [])],
      widening: flare ? wave * flare.widen * Math.min(1, rate / flare.rate) : 0,
    };
  }
  return (time) => {
    const t = Math.max(start, Math.min(end, time));
    return {
      breath: chest(t),
      twitches: touches.flatMap(
        ({ at, rise, duration, amplitude, centre, delta }) => {
          const elapsed = t - at;
          if (elapsed <= 0 || elapsed >= duration) return [];
          const u = elapsed <= rise
            ? elapsed / rise
            : (duration - elapsed) / (duration - rise);
          return [
            {
              centre: V.copy(centre),
              offset: V.copy(delta),
              slide: jerk.profile(u).s * amplitude,
            },
          ];
        },
      ),
    };
  };
}
