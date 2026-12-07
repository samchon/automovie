import type {
  IAutoMovieClip,
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareProjectileDragFlight } from "../projectile-flight/prepareProjectileDragFlight";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import { PROJECTILE_FORWARD } from "./PROJECTILE_FORWARD";
import { prepareAirProjectile } from "./prepareAirProjectile";

/** Bake a projectile's position and attitude into a node clip at `fps`. */
export function bakeProjectileTrajectory(
  node: string,
  p: IAutoMovieProjectile,
  duration: number,
  fps: number,
): IAutoMovieClip {
  if (duration <= 0)
    throw new RangeError(
      `projectile trajectory duration must be > 0 seconds, but was ${duration}`,
    );
  if (fps <= 0)
    throw new RangeError(`projectile trajectory fps must be > 0, but was ${fps}`);

  const flight: IAutoMovieProjectile =
    p.drag === undefined || p.flight !== undefined
      ? p
      : { ...p, flight: prepareProjectileDragFlight(p, duration) };
  const at: (t: number) => IAutoMovieProjectileState =
    prepareAirProjectile(flight);
  const count: number = Math.max(1, Math.round(duration * fps));
  const times: number[] = [];
  const pos: number[] = [];
  const rot: number[] = [];
  for (let i: number = 0; i <= count; ++i) {
    const t: number = (i / count) * duration;
    const { position, velocity, rotation }: IAutoMovieProjectileState = at(t);
    times.push(t);
    pos.push(position.x, position.y, position.z);

    // A stated attitude turns the body; without one the nose follows the arc.
    const q: IAutoMovieQuaternion =
      rotation ?? shortestArcBetween(PROJECTILE_FORWARD, velocity);
    rot.push(q.x, q.y, q.z, q.w);
  }
  return {
    id: `trajectory:${node}`,
    name: null,
    duration,
    loop: "none",
    tracks: [
      {
        channel: { kind: "node", node, path: "translation" },
        times,
        values: pos,
        interpolation: "linear",
      },
      {
        channel: { kind: "node", node, path: "rotation" },
        times,
        values: rot,
        interpolation: "linear",
      },
    ],
  };
}
