import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";
import type { IRingView } from "./IRingView";
import { closeRing } from "./closeRing";
import { cutSeconds } from "./cutSeconds";
import { fitCurve } from "./fitCurve";
import { foldCurve } from "./foldCurve";
import { lengthOf } from "./lengthOf";
import { readKnot } from "./readKnot";
import { viewRing } from "./viewRing";

/**
 * Lay the two open coordinates of a ring so that it stays closed, or give `null` when no
 * closed form does it.
 *
 * It takes a ring that stays in a plane. Each pose is solved by itself. The ring keeps the
 * way in which it bends at the begin, and a hinge that goes around goes on counting. What
 * lies between the poses is written so that the end misses its place by less than the
 * tolerance of a distance.
 *
 * @param open Numbers of both, whose values in `still` are those with which the body begins.
 * @param near Greatest difference of two values of each that are one.
 */
export function followRing(
  rig: IAutoMovieResolvedRig,
  loop: IAutoMovieResolvedRig.ILoop,
  open: readonly [number, number],
  { coordinates, still }: Pick<IAutoMovieResolvedPieces, "coordinates" | "still">,
  life: IAutoMovieMotionInterval,
  near: { readonly distance: number; readonly time: number; readonly values: readonly [number, number] },
): readonly [IAutoMovieStagedCurve | Float64Array, IAutoMovieStagedCurve | Float64Array] | null {
  const ways: readonly [number[], number[]] = [
    wayBeside(rig, loop.a.link, loop.b.link),
    wayBeside(rig, loop.b.link, loop.a.link),
  ];
  const all: readonly number[] = [...ways[0], ...ways[1]];
  if (
    all.some((one: number): boolean => rig.coordinates[one]!.motion !== "turn" && rig.coordinates[one]!.motion !== "slide")
  )
    return null;
  const pairOf = (
    { joints }: IRingView,
  ): readonly [IRingView.IJoint, IRingView.IJoint] => {
    const [first, second]: readonly IRingView.IJoint[] = joints.filter(
      ({ coordinate }): boolean => open.includes(coordinate),
    );
    return [first!, second!];
  };
  const begun: IRingView | null = viewRing(rig, loop, ways, still);
  const bend: number | null = begun === null
    ? null
    : (closeRing(begun, ...pairOf(begun), null)?.bend ?? null);
  if (bend === null || bend === 0) return null;

  let last: readonly number[] = open.map((one: number): number => still[one]!);
  // The size of a ring and the fit of its curve ask for the same seconds.
  const solved: Readonly<Record<AutoMovieCompilerSide, Map<number, IRingState | string>>> = {
    left: new Map(),
    right: new Map(),
  };
  const solve = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IRingState | string => {
    const known: IRingState | string | undefined = solved[side].get(second);
    if (known === undefined) {
      const state: IRingState | string = close(second, side);
      solved[side].set(second, state);
      return state;
    }
    if (typeof known !== "string") last = known.values;
    return known;
  };
  const close = (
    second: number,
    side: AutoMovieCompilerSide,
  ): IRingState | string => {
    const values: Float64Array = Float64Array.from(still);
    const rates: Map<number, number> = new Map();
    for (const one of all) {
      const curve: IAutoMovieStagedCurve | null = coordinates[one]!;
      if (curve === null || open.includes(one)) continue;
      const { value, rate }: ICurveKnot = readKnot(curve, second, side);
      values[one] = value[0]!;
      rates.set(one, rate[0]!);
    }
    const apart: IRingView | null = viewRing(rig, loop, ways, values);
    if (apart === null) return `The ring leaves its plane at ${second} s.`;
    const pair: readonly [IRingView.IJoint, IRingView.IJoint] = pairOf(apart);
    const closed = closeRing(apart, ...pair, bend);
    if (closed === null) return `The ring cannot be closed at ${second} s.`;
    for (const [index, { coordinate, turn }] of pair.entries()) {
      const found: number = values[coordinate]! + closed.changes[index]!;
      const round: number = turn === 0
        ? Infinity
        : (2 * Math.PI) / Math.abs(turn);
      values[coordinate] =
        found + (turn === 0 ? 0 : round * Math.round((last[open.indexOf(coordinate)]! - found) / round));
    }
    last = open.map((one: number): number => values[one]!);

    const { joints }: IRingView = viewRing(rig, loop, ways, values)!;
    const [a, b]: readonly IRingView.IJoint["shift"][] = open.map(
      (one: number) => joints.find(({ coordinate }): boolean => coordinate === one)!.shift,
    );
    const gap: [number, number] = [0, 0];
    for (const { coordinate, shift } of joints) {
      gap[0] -= (rates.get(coordinate) ?? 0) * shift[0];
      gap[1] -= (rates.get(coordinate) ?? 0) * shift[1];
    }
    const whole: number = a![0] * b![1] - a![1] * b![0];
    const moves: boolean = gap[0] !== 0 || gap[1] !== 0;
    if (whole === 0 && moves)
      return `The ring lies straight at ${second} s, and there its speeds have no answer.`;
    return {
      values: [last[0]!, last[1]!],
      rates: moves
        ? [
            (gap[0] * b![1] - gap[1] * b![0]) / whole,
            (a![0] * gap[1] - a![1] * gap[0]) / whole,
          ]
        : [0, 0],
      levers: [lengthOf(a!), lengthOf(b!)],
    };
  };

  const first: IRingState | string = solve(life.start, "right");
  if (typeof first === "string") return null;
  const given: readonly (IAutoMovieStagedCurve | null)[] = all.map(
    (one: number) => (open.includes(one) ? null : coordinates[one]!),
  );
  if (life.end <= life.start || given.every((curve): boolean => curve === null))
    return [Float64Array.of(first.values[0]), Float64Array.of(first.values[1])];

  // Each number is counted in shares of what it may miss by, so both are written as one curve.
  const seconds: readonly number[] = cutSeconds(given, life, []);
  const scales: number[] = near.values.map((one: number): number => 1 / one);
  for (const second of seconds) {
    const state: IRingState | string = solve(
      second,
      second === life.end ? "left" : "right",
    );
    if (typeof state === "string") return null;
    for (const [index, lever] of state.levers.entries())
      scales[index] =
      Math.max(scales[index]!, lever / near.distance);
  }
  last = first.values;
  const written: IAutoMovieStagedCurve | string = fitCurve(
    "scalar",
    (second: number, side: AutoMovieCompilerSide): ICurveKnot | string => {
      const state: IRingState | string = solve(second, side);
      if (typeof state === "string") return state;
      const scaled = (numbers: readonly number[]): number[] =>
        numbers.map(
          (one: number, index: number): number => scales[index]! * one,
        );
      return { second, value: scaled(state.values), rate: scaled(state.rates) };
    },
    seconds,
    1,
    near.time,
  );
  if (typeof written === "string") return null;
  const part = (index: 0 | 1): IAutoMovieStagedCurve | Float64Array =>
    foldCurve({
      kind: "scalar",
      width: 1,
      times: written.times,
      coefficients: written.coefficients.filter((_, at: number): boolean => Math.floor(at / 4) % 2 === index).map(
        (one: number): number => one / scales[index]!,
      ),
    });
  return [part(0), part(1)];
}

/** What the two open coordinates are in a closed ring. */
interface IRingState {
  readonly values: readonly [number, number];
  readonly rates: readonly [number, number];

  /** Metres that the end goes by one unit of each. */
  readonly levers: readonly [number, number];
}

/** Coordinates that carry one link and not the other, from the root on. */
function wayBeside(
  { links }: IAutoMovieResolvedRig,
  link: number,
  other: number,
): number[] {
  const shared: Set<number> = new Set();
  for (let at: number = other; at >= 0; at = links[at]!.parent) shared.add(at);
  const way: number[] = [];
  for (
    let at: number = link;
    at >= 0 && !shared.has(at);
    at = links[at]!.parent
  )
    for (let slot: number = links[at]!.count -
      1; slot >= 0; --slot)
      way.unshift(links[at]!.first + slot);
  return way;
}
