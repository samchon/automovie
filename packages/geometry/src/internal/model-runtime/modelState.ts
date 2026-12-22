import type {
  IAutoMovieAffordanceCoupling, IAutoMovieModelProducts, IAutoMovieModelReader,
} from "@automovie/interface";

import { prepareInterpolateCoupling } from "../articulated-rig/prepareInterpolateCoupling";
import type { IModelRecord } from "./IModelRecord";
import { lineTurn } from "./lineTurn";

export function modelState(record: IModelRecord): (input: IAutoMovieModelReader.IState) => IAutoMovieModelReader.IState {
  const joints: Map<string, IAutoMovieModelProducts.IJoint> = new Map(record.joints.map((j) => [j.id, j]));
  const forward = new Map<IAutoMovieAffordanceCoupling, (x: number) => number>();
  const backward = new Map<IAutoMovieAffordanceCoupling, (x: number) => number>();
  const followers: Map<string, IAutoMovieAffordanceCoupling> = new Map();
  for (const { id, follows } of record.model.affordances) {
    if (!follows) continue;
    if (joints.get(id)?.axes.length !== 1 || joints.get(follows.id)?.axes.length !== 1)
      throw new RangeError(`Invalid transmission at ${id}`);
    if (follows.type === "table") {
      const points = follows.table;
      if (points.length < 2) throw new RangeError("Missing travel table intervals");
      const sign: number = Math.sign(points[1]!.follower - points[0]!.follower);
      for (let k: number = 1; k < points.length; ++k) {
        const a = points[k - 1]!;
        const b = points[k]!;
        if (b.leader <= a.leader || (follows.reversible && sign * (b.follower - a.follower) <= 0))
          throw new RangeError(`Ambiguous transmission table at ${id}`);
      }
      if (record.drives && Object.hasOwn(record.drives, id)) {
        const drive = record.drives[id]!;
        forward.set(follows, (x: number): number => lineTurn(drive, x) * (180 / Math.PI));
      } else {
        const xs = points.map((p) => p.leader);
        const ys = points.map((p) => p.follower);
        forward.set(follows, prepareInterpolateCoupling(xs, ys));
        if (follows.reversible)
          backward.set(follows, sign > 0 ? prepareInterpolateCoupling(ys, xs)
            : prepareInterpolateCoupling([...ys].reverse(), [...xs].reverse()));
      }
    } else if (!follows.ratio && follows.reversible) throw new RangeError("Cannot invert a zero ratio");
    followers.set(id, follows);
  }
  const order: string[] = [];
  const active: Set<string> = new Set();
  const done: Set<string> = new Set();
  for (const id of joints.keys()) visit(id);
  return (input: IAutoMovieModelReader.IState): IAutoMovieModelReader.IState => {
    const rows: Map<string, readonly number[]> = new Map();
    for (const [name, supplied] of Object.entries(input)) {
      let id: string = name;
      let row: readonly number[] = supplied;
      check(id, row);
      while (followers.has(id)) {
        const edge: IAutoMovieAffordanceCoupling = followers.get(id)!;
        if (!edge.reversible) throw new RangeError(`Drive ${edge.id} instead of ${name}`);
        row = [couple(edge, row[0]!, true)];
        id = edge.id;
      }
      if (rows.has(id)) throw new RangeError(`Multiple drives on ${id}`);
      rows.set(id, row);
    }
    for (const id of order) {
      const edge = followers.get(id);
      const row: readonly number[] = edge ? [couple(edge, rows.get(edge.id)![0]!, false)]
        : rows.get(id) ?? joints.get(id)!.axes.map(() => 0);
      check(id, row);
      rows.set(id, row);
    }
    return Object.fromEntries(order.map((id: string) => [id, rows.get(id)!]));
  };

  function visit(id: string): void {
    if (done.has(id)) return;
    if (active.has(id)) throw new RangeError(`Cyclic transmission at ${id}`);
    active.add(id);
    const edge = followers.get(id);
    if (edge) visit(edge.id);
    active.delete(id);
    order.push(id);
    done.add(id);
  }

  function check(id: string, row: readonly number[]): void {
    const joint = joints.get(id);
    if (!joint || !Array.isArray(row) || row.length !== joint.axes.length)
      throw new RangeError(`Invalid coordinates for ${id}`);
    for (const [index, axis] of joint.axes.entries()) {
      const x: number = row[index]!;
      // Ratio coupling division or multiplication can overflow to Infinity.
      if (Math.abs(x) === Infinity || (axis.range && (x < axis.range[0] || x > axis.range[1])))
        throw new RangeError(`Coordinate outside travel on ${id}.${axis.channel}`);
    }
  }

  function couple(edge: IAutoMovieAffordanceCoupling, x: number, reverse: boolean): number {
    if (edge.type === "ratio") return reverse ? x / edge.ratio : x * edge.ratio;
    const from = reverse ? "follower" : "leader";
    const first = edge.table[0]![from];
    const last = edge.table.at(-1)![from];
    if (x < Math.min(first, last) || x > Math.max(first, last))
      throw new RangeError(`No transmission interval on ${edge.id}`);
    return (reverse ? backward : forward).get(edge)!(x);
  }
}
