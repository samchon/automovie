import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHead } from "./IHumanHead";
import { indexHumanHeadSamples } from "./indexHumanHeadSamples";
import { projectHumanNasalWall } from "./projectHumanNasalWall";

/** Nets from which the skin before a point of the face and beside a point of the ear is looked for. */
const NET: INet = { from: 1.1, to: 2.7, step: 0.04, turns: [0, 90], turn: 4 };
const BESIDE: INet = {
  from: 1,
  to: 2.4,
  step: 0.05,
  turns: [-60, 44],
  turn: 4,
};
/**
 * Look for the skin along one axis from a place on the other two: Newton's
 * method on the place and the direction, from the nearest point of a net.
 *
 * Each step corrects the slopes of the skin by what it brought (Broyden 1965), so a round
 * reads the skin once. The slopes are read again only where a step came no nearer.
 */
export function prepareHumanHeadLookup(
  skin: IHumanHead["at"], view: "front" | "side",
  precision: number = 1,
): {
  readonly at: (first: number, second: number) => number;
  readonly slope: (first: number, second: number) => readonly [number, number];
  readonly nasalSupport: (origin: AutoMovieVector3Tuple, sin: number, cos: number) => ReturnType<typeof projectHumanNasalWall>;
} {
  const close = CLOSE * precision;
  const tangentSquared = TANGENT_SQUARED * precision * precision;
  const net = view === "front" ? NET : BESIDE;
  const [a, b, along] = view === "front"
    ? [0, 1, 2] as const
    : [1, 2, 0] as const;
  // Reading landmarks alone needs neither search net. Each direction
  // samples its own section grid once when a surface point is requested.
  type INode = { readonly place: number; readonly turn: number; readonly at: AutoMovieVector3Tuple; slopes?: ISlopes };
  type ISlopes = { readonly byPlace: AutoMovieVector3Tuple; readonly byTurn: AutoMovieVector3Tuple };
  const grid: INode[] = [];
  function sample(): (first: number, second: number) => INode {
    for (let place: number = net.from; place < net.to; place += net.step)
      for (
        let turn: number = net.turns[0];
        turn <= net.turns[1];
        turn += net.turn
      )
        grid.push({ place, turn, at: skin(place, turn) });
    const find = indexHumanHeadSamples(
      grid.map(({ at }) => at),
      a,
      b,
    );
    return (first, second) => grid[find(first, second)]!;
  }
  // A small projected miss can still span most of a cell at the silhouette.
  // Bound every tangent correction in the parameter plane as well.
  const localStep = (way: readonly [number, number]): boolean => {
    const p = way[0] / net.step;
    const t = way[1] / net.turn;
    return p * p + t * t <= 0.005 * 0.005;
  };
  let find: ReturnType<typeof sample> | undefined;
  interface IResult {
    readonly first: number;
    readonly second: number;
    readonly nearest: INode;
    readonly nearestAway: number;
    slopes?: ISlopes;
    gradient?: readonly [number, number];
    depth?: number;
    readonly fresh: boolean;
    readonly slopesAt: (node: INode) => ISlopes;
    readonly wayFrom: (node: INode, tangent: ISlopes) => readonly [number, number] | undefined;
  }
  let previous: IResult | undefined;
  const search = (first: number, second: number): IResult => {
    if (previous && Object.is(first, previous.first) && Object.is(second, previous.second))
      return previous;
    find ??= sample();
    const away = (at: AutoMovieVector3Tuple): number => {
      const x = at[a] - first;
      const y = at[b] - second;
      return x * x + y * y;
    };
    let nearest: INode = find(first, second);
    let nearestAway: number = away(nearest.at);
    const slopesAt = ({ place, turn, at }: INode): ISlopes => ({
      byPlace: AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(skin(place + 1e-4, turn), at), 1e4),
      byTurn: AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(skin(place, turn + 1e-2), at), 1e2),
    });
    /** Ways along the place and the direction that lead from a point to the wanted one, as far as its slopes tell. */
    const wayFrom = (
      { at }: INode,
      { byPlace, byTurn }: ISlopes,
    ): readonly [number, number] | undefined => {
      const x = first - at[a];
      const y = second - at[b];
      const area: number = byPlace[a] * byTurn[b] - byPlace[b] * byTurn[a];
      return Math.abs(area) < 1e-9
        ? undefined
        : [
            (x * byTurn[b] - y * byTurn[a]) / area,
            (byPlace[a] * y - byPlace[b] * x) / area,
          ];
    };
    // The first derivatives depend only on this grid point. Keep them
    // with the node, never the target-dependent Broyden corrections.
    if (nearestAway === 0) {
      previous = { first, second, nearest, nearestAway, fresh: true, slopesAt, wayFrom, depth: nearest.at[along] };
      return previous;
    }
    nearest.slopes ??= slopesAt(nearest);
    let slopes: ISlopes = nearest.slopes;
    // The net shares its initial tangent across targets. Subsequent
    // corrections belong to this search and can update one pair in place.
    let corrected: ISlopes | undefined;
    let fresh: boolean = true;
    let share: number = 1;
    let last: number = Infinity;
    // Beyond the outline of the face no round comes nearer any more, and the nearest place stands.
    for (
      let round: number = 0;
      round < ROUNDS && nearestAway > 0 && last > close;
      ++round
    ) {
      const way: readonly [number, number] | undefined = wayFrom(
        nearest,
        slopes,
      );
      if (!way) break;
      if (nearestAway <= close * close && localStep(way)) {
        const correction = way[0] * slopes.byPlace[along] + way[1] * slopes.byTurn[along];
        if (Math.abs(correction) <= close) break;
      }
      // The face depth can finish on the secant after a successful step.
      // Keep the correction inside the tangent neighbourhood and within
      // one two-hundredth of a grid interval (at most 0.02 degrees around the
      // head). At a grazing angle even a small projected miss can need a
      // long step along the skin. The ear has its own seating constraint.
      if (view === "front" && !fresh && nearestAway < tangentSquared && localStep(way)) {
        const correction = way[0] * slopes.byPlace[along] + way[1] * slopes.byTurn[along];
        // Near a grazing incidence the depth changes much faster than
        // the projection. Keep solving on the surface in that case.
        if (correction * correction <= 4 * nearestAway) {
          const depth = nearest.at[along] + correction;
          previous = { first, second, nearest, nearestAway, slopes, fresh, slopesAt, wayFrom, depth };
          return previous;
        }
      }
      const up = share * Math.max(-net.step, Math.min(net.step, way[0]));
      const over = share * Math.max(-net.turn, Math.min(net.turn, way[1]));
      const next: INode = {
        place: nearest.place + up,
        turn: nearest.turn + over,
        at: skin(nearest.place + up, nearest.turn + over),
      };
      const now: number = away(next.at);
      if (now < nearestAway) {
        const moved = AutoMovieGeometrySolidVector.sub(next.at, nearest.at);
        last = AutoMovieGeometrySolidVector.norm(moved);
        // A step of the net is one unit along either way. Skip Broyden's rank-1
        // update once steps drop below 1e-5 of a cell so float64 cancellation in
        // `next.at - nearest.at` is never amplified by dividing by `p² + t²`.
        const p = up / net.step;
        const t = over / net.turn;
        const norm2: number = p * p + t * t;
        if (norm2 > 1e-10) {
          // Apply the rank-one correction directly to the two tangent
          // columns. Keep the seed slopes intact for other targets.
          const a = slopes.byPlace;
          const b = slopes.byTurn;
          const inverse = 1 / norm2;
          const dx = (moved[0] - (0 + up * a[0] + over * b[0])) * inverse;
          const dy = (moved[1] - (0 + up * a[1] + over * b[1])) * inverse;
          const dz = (moved[2] - (0 + up * a[2] + over * b[2])) * inverse;
          const along = p / net.step;
          const around = t / net.turn;
          corrected ??= { byPlace: [0, 0, 0], byTurn: [0, 0, 0] };
          const { byPlace, byTurn } = corrected;
          byPlace[0] = a[0] + dx * along;
          byPlace[1] = a[1] + dy * along;
          byPlace[2] = a[2] + dz * along;
          byTurn[0] = b[0] + dx * around;
          byTurn[1] = b[1] + dy * around;
          byTurn[2] = b[2] + dz * around;
          slopes = corrected;
        }
        nearest = next;
        nearestAway = now;
        fresh = false;
        share = 1;
      } else if (fresh) share /= 4;
      else {
        slopes = slopesAt(nearest);
        fresh = true;
      }
    }
    previous = { first, second, nearest, nearestAway, slopes, fresh, slopesAt, wayFrom };
    return previous;
  };
  return {
    nasalSupport: (origin, sin, cos) => {
      let support: ReturnType<typeof projectHumanNasalWall> | undefined;
      return (left, out) => {
        find ??= sample();
        support ??= projectHumanNasalWall(skin, grid, origin, sin, cos, precision);
        return support(left, out);
      };
    },
    at: (first, second) => {
      const result = search(first, second);
      if (result.depth !== undefined) return result.depth;
      const { nearest, nearestAway, wayFrom } = result;
      const slopes = result.slopes!;
      // The short way that is left goes along the slope of the skin.
      const rest: readonly [number, number] | undefined = nearestAway < tangentSquared
        ? wayFrom(nearest, slopes)
        : undefined;
      const correction = rest && localStep(rest)
        ? rest[0] * slopes.byPlace[along] + rest[1] * slopes.byTurn[along]
        : 0;
      result.depth = nearest.at[along] +
        (Math.abs(correction) <= close || correction * correction <= 4 * nearestAway ? correction : 0);
      return result.depth;
    },
    slope: (first, second) => {
      const result = search(first, second);
      if (result.gradient) return result.gradient;
      const { nearest, fresh, slopesAt } = result;
      let slopes = result.slopes;
      if (!slopes) {
        nearest.slopes ??= slopesAt(nearest);
        slopes = nearest.slopes;
      }
      // Broyden keeps secant slopes from the step; refresh the local tangent at
      // the converged point (one sample on the mirror plane, two elsewhere).
      const local: ISlopes = fresh
        ? slopes
        : view === "front" && first === 0
          ? {
              byPlace: AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(skin(nearest.place + 1e-4, nearest.turn), nearest.at), 1e4),
              byTurn: slopes.byTurn,
            }
          : slopesAt(nearest);
      const { byPlace, byTurn } = local;
      const area: number = byPlace[a] * byTurn[b] - byPlace[b] * byTurn[a];
      result.gradient = Math.abs(area) < 1e-9
        ? [0, 0]
        : [
            (byPlace[along] * byTurn[b] - byTurn[along] * byPlace[b]) / area,
            (byTurn[along] * byPlace[a] - byPlace[along] * byTurn[a]) / area,
          ];
      return result.gradient;
    },
  };
}
interface INet {
  readonly from: number;
  readonly to: number;
  readonly step: number;
  readonly turns: readonly [number, number];
  readonly turn: number;
}
/**
 * Most rounds of a look, and the way in millimetres to which it comes near its place.
 *
 * Derived: the closest reader is the plate of the ear, which is seated to a thousandth of a millimetre, a hundredth of what is seen of
 * the skin (`HUMAN_SKIN_ACCURACY`). The way that is left follows the slope of the skin, so its own error is a share of that thousandth.
 */
const ROUNDS: number = 16;
const CLOSE: number = 1e-3;

/** Squared millimetres within which the last step may follow the tangent of the skin. */
const TANGENT_SQUARED: number = 1e-3;
