import { AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieMotionPropLaunchAimAngle,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Resolve an elevation at authoring and again from the displayed release. */
export function aimHumanCustodyAngle(
  origin: IAutoMovieVector3,
  aim: IAutoMovieMotionPropLaunchAimAngle,
): IAutoMovieVector3 {
  const { point, elevation, scattered }: IAutoMovieMotionPropLaunchAimAngle = aim;
  const gravity: number = AutoMovieEngineGravity.STANDARD;
  const nominal: IAutoMovieVector3 | undefined =
    humanCustodyAngled(origin, point, elevation, gravity);
  if (nominal === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "aim.elevation",
      value: elevation,
      feasible: {
        kind: "range",
        minimum:
          (Math.atan2(
            point.y - origin.y,
            Math.hypot(point.x - origin.x, point.z - origin.z),
          ) * 180) / Math.PI,
        maximum: 90,
        unit: "degrees",
        open: "both",
      },
      reason: `no release speed at ${elevation} degrees reaches the target`,
      fix: "release above the line from the release point to the target",
    });
  // Nominal feasibility is independent of the draw.
  return scattered === undefined ? nominal :
    humanCustodyAngled(origin, scattered, elevation, gravity) ?? nominal;
}

/*
 * The release velocity of a projectile from `point` that passes through
 * `target` when released `elevation` degrees above the horizontal, under
 * gravity `g` downward: from y = R tan θ − g R² / (2 v² cos² θ) over the
 * horizontal distance R and the rise Δy, v² = g R² / (2 cos² θ (R tan θ − Δy)).
 * Undefined when no speed reaches it (the target lies on or above the
 * release line, R tan θ ≤ Δy) or the target is straight above or below.
 */
export function humanCustodyAngled(
  point: IAutoMovieVector3,
  target: IAutoMovieVector3,
  elevation: number,
  g: number,
): IAutoMovieVector3 | undefined {
  const dx: number = target.x - point.x;
  const dz: number = target.z - point.z;
  const rise: number = target.y - point.y;
  const range: number = Math.hypot(dx, dz);
  const theta: number = (elevation * Math.PI) / 180;
  const cos: number = Math.cos(theta);
  const over: number = range * Math.tan(theta) - rise;
  if (range < 1e-9 || over <= 0 || cos <= 0) return undefined;
  const speed: number = Math.sqrt(
    (g * range * range) / (2 * cos * cos * over),
  );
  return {
    x: speed * cos * (dx / range),
    y: speed * Math.sin(theta),
    z: speed * cos * (dz / range),
  };
}
