import type {
  IAutoMovieBallisticSolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { add } from "../vectors/vector3/add";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { IBallisticMuzzle } from "./IBallisticMuzzle";

/** Prepare a solver of the launch velocity that lands a fixed-speed shot. */
export function prepareSolveBallisticLaunch(
  origin: IAutoMovieVector3,
  speed: number,
  gravity: IAutoMovieVector3,
  arc: "direct" | "high",
): (target: IAutoMovieVector3) => IAutoMovieBallisticSolution | null {
  if (speed <= 0) return (): null => null;

  const g: number = length(gravity);

  // No gravity: a straight shot down the sightline.
  if (g < 1e-9)
    return (target: IAutoMovieVector3): IAutoMovieBallisticSolution | null => {
      const delta: IAutoMovieVector3 = subtract(target, origin);
      const range: number = length(delta);
      if (range < 1e-9) return null;
      return {
        velocity: scale(normalize(delta), speed),
        time: range / speed,
      };
    };

  const up: IAutoMovieVector3 = scale(gravity, -1 / g); // unit "up" (against gravity)
  const s2: number = speed * speed;
  const s4: number = s2 * s2;
  const high: boolean = arc === "high";
  const muzzles: readonly IBallisticMuzzle[] = [speed, -speed].map(
    (v: number): IBallisticMuzzle => ({
      v,
      v2: v * v,
      velocity: scale(up, v),
    }),
  );
  return (target: IAutoMovieVector3): IAutoMovieBallisticSolution | null => {
    const delta: IAutoMovieVector3 = subtract(target, origin);
    const h: number = dot(delta, up); // signed height along up
    const horizontal: IAutoMovieVector3 = subtract(delta, scale(up, h));
    const d: number = length(horizontal);

    // Purely vertical target: fire straight up/down; solve when it reaches h.
    if (d < 1e-9) {
      // origin + v·t + ½·(−g)·t² = h with v = ±speed along up, i.e.
      // ½·g·t² − v·t + h = 0 → t = (v ± √(v²−2gh)) / g. `arc` picks among the
      // strictly-positive crossings exactly as the range equation's ±root does
      // (#1142): `direct` is the faster, lower flight (the rising first contact
      // overhead; fired straight down at a target below), `high` the lobbed one
      // (the descending re-crossing overhead; fired up and falling past a target
      // below). Firing away from the target contributes no positive root, so the
      // sweep over both muzzle signs self-selects the feasible flights.
      let best: IAutoMovieBallisticSolution | null = null;
      for (const muzzle of muzzles) {
        const disc: number = muzzle.v2 - 2 * g * h;
        if (disc < 0) continue;
        const root: number = Math.sqrt(disc);
        for (const t of [(muzzle.v - root) / g, (muzzle.v + root) / g]) {
          if (t <= 1e-9) continue;
          if (best === null || (high ? t > best.time : t < best.time))
            best = { velocity: muzzle.velocity, time: t };
        }
      }
      return best === null
        ? null
        : { velocity: { ...best.velocity }, time: best.time };
    }

    // Range equation for the launch angle θ above the horizontal.
    const disc: number = s4 - g * (g * d * d + 2 * h * s2);
    if (disc < 0) return null; // out of range at this speed
    const root: number = Math.sqrt(disc);
    const tanTheta: number = (s2 + (high ? root : -root)) / (g * d);
    const cosTheta: number = 1 / Math.sqrt(1 + tanTheta * tanTheta);
    const sinTheta: number = tanTheta * cosTheta;

    const horizontalDir: IAutoMovieVector3 = scale(horizontal, 1 / d);
    const velocity: IAutoMovieVector3 = add(
      scale(horizontalDir, speed * cosTheta),
      scale(up, speed * sinTheta),
    );
    return { velocity, time: d / (speed * cosTheta) };
  };
}
