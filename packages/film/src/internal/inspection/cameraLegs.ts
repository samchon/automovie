import { AutoMovieGeometrySpatialPath } from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieShotPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareShotEasing } from "../camera/prepareShotEasing";
import type { ICameraLeg } from "./ICameraLeg";

/**
 * Divide the travel of a camera along its path into legs without a jump.
 *
 * The way over a span is `|d_b - d_a| (E(to) - E(from))`, with the distances of
 * both keys and the easing `E` between them. No easing turns back, so this is
 * exact, also where the slope of the easing has no bound.
 *
 * @param origin Film second at which the shot clock reads zero.
 * @param terminal Whether the pose at `end` itself is seen. A camera that jumps
 *   there is then checked on both sides.
 * @returns Null when the path or an easing is degenerate.
 */
export function cameraLegs(
  input: IAutoMovieCompilerQueryContext.IData<IAutoMovieShotPath>,
  origin: number,
  start: number,
  end: number,
  terminal: boolean,
): readonly ICameraLeg[] | null {
  const path: ReturnType<typeof AutoMovieGeometrySpatialPath.prepare> = AutoMovieGeometrySpatialPath.prepare(
    input.path,
  );
  if (!path) return null;
  const { at: locate } = path;
  const { keys, outside } = input;
  // Two places, each off its chord by at most the deviation. Omitted, that is a
  // millimetre. A straight path is its own chord.
  const slack: number = input.path.join === "straight"
    ? 0
    : 2 * (input.path.deviation ?? 1e-3);
  const legs: ICameraLeg[] = [];
  function add(
    from: number,
    to: number,
    leg: Omit<ICameraLeg, "start" | "end">,
  ): void {
    const lo: number = Math.max(from, start);
    const hi: number = Math.min(to, end);
    if (lo < hi || (lo === hi &&
      lo === end &&
      (terminal ||
      start === end)))
      legs.push({ start: lo, end: hi, ...leg });
  }
  function rest(distance: number): Omit<ICameraLeg, "start" | "end"> {
    const { position } = locate(distance);
    return { rest: distance, at: () => position, way: null, slack: 0 };
  }
  const absent: Omit<ICameraLeg, "start" | "end"> = {
    rest: null,
    at: () => null,
    way: null,
    slack: 0,
  };
  const first: number = keys[0]!.seconds + origin;
  const last: number = keys[keys.length - 1]!.seconds + origin;
  if (start < first)
    add(-Infinity, first, outside === "hold" ? rest(keys[0]!.distance) : absent);
  for (let i: number = 1; i < keys.length; ++i) {
    const a: typeof keys[number] = keys[i - 1]!;
    const b: typeof keys[number] = keys[i]!;
    const from: number = a.seconds + origin;
    const to: number = b.seconds + origin;
    const curve: ReturnType<typeof prepareShotEasing> = prepareShotEasing(
      a.easing,
    );
    if (!curve) return null;
    const ease: NonNullable<typeof curve> = curve;
    if (a.easing === "step" || a.distance === b.distance) {
      add(from, to, rest(a.distance));
      continue;
    }
    function distance(second: number): number {
      return a.distance +
        (b.distance -
        a.distance) * ease((second - from) / (to - from));
    }
    add(from, to, {
      rest: null,
      at: (second: number): IAutoMovieVector3 => locate(distance(second)).position,
      way: (left: number, right: number): number =>
        Math.abs(distance(right) - distance(left)),
      slack,
    });
  }
  if (outside === "hold" || end === last)
    add(last, outside === "hold" ? Infinity : last, rest(keys[keys.length - 1]!.distance));
  else if (end > last) add(last, Infinity, absent);
  return legs;
}
