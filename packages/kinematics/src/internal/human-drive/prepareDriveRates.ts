import { AutoMovieGeometryKeyframeSearch as Search } from "@automovie/geometry";
import type {
  IAutoMovieAffordanceCoupling as Coupling,
  IAutoMovieModelReader,
} from "@automovie/interface";

import type { IDriveModel } from "./IDriveModel";
import type { IDriveTrack } from "./IDriveTrack";

export function prepareDriveRates(
  model: IDriveModel,
  tracks: ReadonlyMap<string, IDriveTrack>,
): ReadonlyMap<string, Rate> {
  const links: Map<string, Map<string, Coupling>> = new Map();
  function link(from: string, to: string, edge: Coupling): void {
    const neighbors: Map<string, Coupling> = links.get(from) ?? new Map();
    neighbors.set(to, edge);
    links.set(from, neighbors);
  }
  for (const { id, follows } of model.affordances) {
    if (!follows) continue;
    link(follows.id, id, follows);
    if (follows.reversible) link(id, follows.id, follows);
  }
  // Model admission has selected exactly one input per transmission.
  const rates: Map<string, Rate> = new Map();
  for (const id of tracks.keys())
    bind(id, (_state, samples, side) => samples.get(id)![side]);
  return rates;

  function bind(id: string, rate: Rate): void {
    rates.set(id, rate);
    const neighbors = links.get(id);
    if (!neighbors) return;
    for (const [next, edge] of neighbors) {
      if (rates.has(next)) continue;
      const reverse: boolean = edge.id === next;
      if (edge.type === "ratio") {
        const factor: number = reverse ? 1 / edge.ratio : edge.ratio;
        bind(
          next,
          (state, samples, side) => factor * rate(state, samples, side),
        );
        continue;
      }
      // Differentiate the declared piecewise-linear coupling. The incoming
      // segment at a knot depends on the sign of the driving velocity.
      const x = reverse ? "follower" : "leader";
      const y = reverse ? "leader" : "follower";
      const table: Coupling.IPoint[] = edge.table[0]![x] < edge.table.at(-1)![x]
        ? edge.table
        : [...edge.table].reverse();
      const slopes: number[] = table.slice(1).map((b, i) =>
        (b[y] - table[i]![y]) / (b[x] - table[i]![x]));
      const after = Search.prepareFirstAfter(table.length, (i) => table[i]![x]);
      bind(next, (state, samples, side) => {
        const speed: number = rate(state, samples, side);
        if (speed === 0) return 0;
        const value: number = state[id]![0]!;
        let index: number = after(value) - 1;
        if (table[index]?.[x] === value && (speed > 0) === (side === "left"))
          --index;
        return speed * slopes[index]!;
      });
    }
  }
}

type Rate = (state: IAutoMovieModelReader.IState, rates: ReadonlyMap<string, ReturnType<IDriveTrack["sample"]>>,
  side: "left" | "right") => number;
