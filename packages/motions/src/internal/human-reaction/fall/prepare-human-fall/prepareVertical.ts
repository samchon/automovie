import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IState as IPrepareHumanFallState } from "./IState";
import type { IDescent as IPrepareHumanFallDescent } from "./IDescent";

/** The vertical quadratic-drag solution, including an upward release. */
export function prepareVertical(launch: IPrepareHumanFallState, k: number, drop: number): IPrepareHumanFallDescent {
  // NASA Glenn, Flight Equations with Drag. The descent solves w' = g - kw².
  // For s = √(gk)t and r = w0 / vt, exp(k drop) = cosh(s) + r sinh(s).
  // Taking exp(s) as the unknown makes the plane crossing a quadratic.
  // https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/flight-equations-with-drag/
  const terminal: number = Math.sqrt(AutoMovieEngineGravity.STANDARD / k);
  const frequency: number = AutoMovieEngineGravity.STANDARD / terminal;
  const initial: number = -launch.velocity.y / terminal;
  const r: number = Math.max(0, initial);
  const angle: number = Math.atan(Math.max(0, -initial));
  const apex: number = angle / frequency;
  // On ascent, drag and gravity both point down: w' = g + kw².
  const rise: number =
    initial < 0 ? Math.log1p(initial * initial) / (2 * k) : 0;
  const depth: number = (drop + rise) * k;
  let elapsed: number;
  if (depth < 1) {
    const m: number = Math.expm1(2 * depth);
    const increase: number = m / (Math.sqrt(r * r + m) + r);
    elapsed = Math.log1p((Math.expm1(depth) + increase) / (1 + r));
  } else {
    const root: number = Math.hypot(
      Math.sqrt(-Math.expm1(-2 * depth)),
      r * Math.exp(-depth),
    );
    elapsed = depth + Math.log((1 + root) / (1 + r));
  }
  const at: IPrepareHumanFallDescent["at"] = (t: number): IPrepareHumanFallState => {
    let y: number;
    let vy: number;
    if (t < apex) {
      const v: number = Math.tan(angle - frequency * t);
      y = rise - Math.log1p(v * v) / (2 * k);
      vy = terminal * v;
    } else {
      const s: number = frequency * (t - apex);
      const u: number = Math.tanh(s);
      const l: number =
        s < 1
          ? Math.log1p(2 * Math.sinh(s / 2) ** 2 + r * Math.sinh(s))
          : s + Math.log1p((Math.expm1(-2 * s) * (1 - r)) / 2);
      y = rise - l / k;
      vy = -terminal * ((r + u) / (1 + r * u));
    }
    return {
      position: { ...launch.position, y: launch.position.y + y },
      velocity: { x: 0, y: vy, z: 0 },
    };
  };
  return { end: apex + elapsed / frequency, at };
}
