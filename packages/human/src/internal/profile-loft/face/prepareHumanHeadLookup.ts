import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHead } from "./IHumanHead";
import { indexHumanHeadSamples } from "./indexHumanHeadSamples";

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
): (first: number, second: number) => number {
  const net = view === "front" ? NET : BESIDE;
  const [a, b, along] = view === "front"
    ? [0, 1, 2] as const
    : [1, 2, 0] as const;
  // Reading landmarks alone needs neither search net. Each direction
  // samples its own section grid once when a surface point is requested.
  type INode = { readonly place: number; readonly turn: number; readonly at: AutoMovieVector3Tuple; slopes?: ISlopes };
  type ISlopes = { readonly byPlace: AutoMovieVector3Tuple; readonly byTurn: AutoMovieVector3Tuple };
  function sample(): (first: number, second: number) => INode {
    const grid: INode[] = [];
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
  let find: ReturnType<typeof sample> | undefined;
  return (first, second) => {
    find ??= sample();
    const away = (at: AutoMovieVector3Tuple): number => {
      const [x, y]: [number, number] = [at[a] - first, at[b] - second];
      return x * x + y * y;
    };
    let nearest: INode = find(first, second);
    let nearestAway: number = away(nearest.at);
    const slopesAt = ({ place, turn, at }: INode): ISlopes => ({
      byPlace: V.scale(V.sub(skin(place + 1e-4, turn), at), 1e4),
      byTurn: V.scale(V.sub(skin(place, turn + 1e-2), at), 1e2),
    });
    /** Ways along the place and the direction that lead from a point to the wanted one, as far as its slopes tell. */
    const wayFrom = (
      { at }: INode,
      { byPlace, byTurn }: ISlopes,
    ): readonly [number, number] | undefined => {
      const [x, y]: [number, number] = [first - at[a], second - at[b]];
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
    nearest.slopes ??= slopesAt(nearest);
    let slopes: ISlopes = nearest.slopes;
    let fresh: boolean = true;
    let share: number = 1;
    let last: number = Infinity;
    // Beyond the outline of the face no round comes nearer any more, and the nearest place stands.
    for (
      let round: number = 0;
      round < ROUNDS && nearestAway > CLOSE * CLOSE && last > CLOSE;
      ++round
    ) {
      const way: readonly [number, number] | undefined = wayFrom(
        nearest,
        slopes,
      );
      if (!way) break;
      const [up, over]: [number, number] = [
        share * Math.max(-net.step, Math.min(net.step, way[0])),
        share * Math.max(-net.turn, Math.min(net.turn, way[1])),
      ];
      const next: INode = {
        place: nearest.place + up,
        turn: nearest.turn + over,
        at: skin(nearest.place + up, nearest.turn + over),
      };
      const moved: AutoMovieVector3Tuple = V.sub(next.at, nearest.at);
      const now: number = away(next.at);
      if (now < nearestAway) {
        last = V.norm(moved);
        // A step of the net is one unit along either way.
        const [p, t]: [number, number] = [up / net.step, over / net.turn];
        const missed: AutoMovieVector3Tuple = V.scale(
          V.sub(
            moved,
            V.combine([
              [up, slopes.byPlace],
              [over, slopes.byTurn],
            ]),
          ),
          1 / (p * p + t * t),
        );
        slopes =
          { byPlace: V.add(slopes.byPlace, V.scale(missed, p / net.step)), byTurn: V.add(slopes.byTurn, V.scale(missed, t / net.turn)) };
        [nearest, nearestAway, fresh, share] = [next, now, false, 1];
      } else if (fresh) share /= 4;
      else [slopes, fresh] = [slopesAt(nearest), true];
    }
    // The short way that is left goes along the slope of the skin.
    const rest: readonly [number, number] | undefined = nearestAway < TANGENT_SQUARED
      ? wayFrom(nearest, slopes)
      : undefined;
    return nearest.at[along] +
      (rest ? rest[0] * slopes.byPlace[along] + rest[1] * slopes.byTurn[along] : 0);
  };
}
interface INet {
  readonly from: number;
  readonly to: number;
  readonly step: number;
  readonly turns: readonly [number, number];
  readonly turn: number;
}
/** Most rounds of a look, and the way in millimetres to which it is exact, a hundredth of what the eye sees on a face. */
const ROUNDS: number = 12;
const CLOSE: number = 1e-3;

/** Squared millimetres within which the last step may follow the tangent of the skin. */
const TANGENT_SQUARED: number = 1e-3;
