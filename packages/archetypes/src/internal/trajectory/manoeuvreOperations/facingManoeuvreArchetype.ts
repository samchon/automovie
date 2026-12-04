import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeTrajectory } from "../../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeManoeuvre } from "../../../core/AutoMovieArchetypeManoeuvre";

/**
 * The windows in which a body on a trajectory faces a target within a half
 * angle of an aim direction, such as a rider loosing to the left.
 */
export function facingManoeuvreArchetype(
  plan: AutoMovieArchetypeTrajectory.IPlan,
  target: IAutoMovieVector3,
  aim: number,
  half: number,
  from: number,
  to: number,
  step: number,
): AutoMovieArchetypeManoeuvre.IWindow[] {
  function inside(seconds: number): boolean {
    const state: AutoMovieArchetypeTrajectory.IState = plan.at(seconds);
    const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      state.placement.rotation,
      { x: 0, y: 0, z: 1 },
    );
    const root: IAutoMovieVector3 = state.placement.translation;
    const heading: number =
      Math.atan2(ahead.x, ahead.z) / AutoMovieArchetypeUnits.DEGREE + aim;
    const bearing: number =
      Math.atan2(target.x - root.x, target.z - root.z) /
      AutoMovieArchetypeUnits.DEGREE;
    return (
      Math.abs(((((bearing - heading) % 360) + 540) % 360) - 180) <= half
    );
  }
  const times: number[] = [];
  for (let k: number = 0; from + k * step < to; ++k)
    times.push(from + k * step);
  times.push(to);
  const readings: boolean[] = times.map(inside);
  const windows: AutoMovieArchetypeManoeuvre.IWindow[] = [];
  for (let k: number = 0; k < times.length; ++k) {
    if (!readings[k]) continue;
    let end: number = k;
    while (end + 1 < times.length && readings[end + 1]) ++end;
    windows.push({
      from: k === 0 ? times[0]! : edge(inside, times[k - 1]!, times[k]!),
      to:
        end === times.length - 1
          ? times[end]!
          : edge(inside, times[end + 1]!, times[end]!),
    });
    k = end;
  }
  return windows;
}

/*
 * Halvings that place a window's end: forty shrink a one-step bracket below a
 * picosecond.
 */
const REFINE: number = 40;

/*
 * The inside end of a bracket between an outside second and an inside one, by
 * bisection.
 */
function edge(
  inside: (seconds: number) => boolean,
  outside: number,
  within: number,
): number {
  let out: number = outside;
  let ins: number = within;
  for (let k: number = 0; k < REFINE; ++k) {
    const middle: number = (out + ins) / 2;
    if (inside(middle)) ins = middle;
    else out = middle;
  }
  return ins;
}
