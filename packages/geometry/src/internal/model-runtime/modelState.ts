import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { prepareInterpolateCoupling } from "../articulated-rig/prepareInterpolateCoupling";
import type { IModelRecord } from "./IModelRecord";
import { lineTurn } from "./lineTurn";

/**
 * Prepare every coordinate of a model from the few that a question states.
 *
 * The answer throws at the first coordinate that does not fit, unless somebody hears
 * it. Then a coordinate past its stop is told and taken as asked, a table is left at its
 * nearest end, and a joint that is unknown or driven by another one is told and left out.
 */
export function modelState(
  record: IModelRecord,
): (
  input: IAutoMovieModelReader.IState,
  tell?: Tell,
) => IAutoMovieModelReader.IState {
  const joints: Map<string, IAutoMovieModelProducts.IJoint> = new Map(
    record.joints.map((j) => [j.id, j]),
  );
  const forward = new Map<IAutoMovieAffordanceCoupling, (x: number) => number>();
  const backward = new Map<IAutoMovieAffordanceCoupling, (x: number) => number>();
  const followers: Map<string, IAutoMovieAffordanceCoupling> = new Map();
  for (const { id, follows } of record.model.affordances) {
    if (!follows) continue;
    if (
      joints.get(id)?.axes.length !== 1 ||
      joints.get(follows.id)?.axes.length !== 1
    )
      throw new RangeError(`Invalid transmission at ${id}`);
    if (follows.type === "table") {
      const points = follows.table;
      if (points.length < 2)
        throw new RangeError("Missing travel table intervals");
      const sign: number = Math.sign(points[1]!.follower - points[0]!.follower);
      for (let k: number = 1; k < points.length; ++k) {
        const a = points[k - 1]!;
        const b = points[k]!;
        if (
          b.leader <= a.leader ||
          (follows.reversible &&
          sign * (b.follower -
          a.follower) <= 0)
        )
          throw new RangeError(`Ambiguous transmission table at ${id}`);
      }
      if (record.drives && Object.hasOwn(record.drives, id)) {
        const drive = record.drives[id]!;
        forward.set(
          follows,
          (x: number): number => lineTurn(drive, x) * (180 / Math.PI),
        );
      } else {
        const xs = points.map((p) => p.leader);
        const ys = points.map((p) => p.follower);
        forward.set(follows, prepareInterpolateCoupling(xs, ys));
        if (follows.reversible)
          backward.set(follows, sign > 0 ? prepareInterpolateCoupling(ys, xs)
            : prepareInterpolateCoupling([...ys].reverse(), [...xs].reverse()));
      }
    } else if (!follows.ratio && follows.reversible)
      throw new RangeError("Cannot invert a zero ratio");
    followers.set(id, follows);
  }
  const order: string[] = [];
  const active: Set<string> = new Set();
  const done: Set<string> = new Set();
  for (const id of joints.keys()) visit(id);
  return (
    input: IAutoMovieModelReader.IState,
    tell?: Tell,
  ): IAutoMovieModelReader.IState => {
    const rows: Map<string, readonly number[]> = new Map();
    /** The joints that the question moves, itself or by a coupling. */
    const asked: Set<string> = new Set();
    /** The coordinates told already, since a drive may bring back the one it was asked by. */
    const past: Set<string> = new Set();
    for (const [name, supplied] of Object.entries(input)) {
      if (
        joints.get(name)?.axes.length !== supplied?.length ||
        !Array.isArray(supplied)
      ) {
        miss([name], `Invalid coordinates for ${name}`, name);
        continue;
      }
      check(name, supplied);
      let id: string = name;
      let row: readonly number[] = supplied;
      let edge: IAutoMovieAffordanceCoupling | undefined = followers.get(id);
      while (edge?.reversible) {
        row = [couple(edge, row[0]!, true)];
        id = edge.id;
        edge = followers.get(id);
      }
      if (edge) miss([name], `Drive ${edge.id} instead of ${name}`, name);
      else if (rows.has(id)) miss([name], `Multiple drives on ${id}`, name);
      else {
        rows.set(id, row);
        asked.add(id);
      }
    }
    for (const id of order) {
      const edge = followers.get(id);
      if (edge && asked.has(edge.id)) asked.add(id);
      const row: readonly number[] = edge
        ? [couple(edge, rows.get(edge.id)![0]!, false)]
        : (rows.get(id) ?? joints.get(id)!.axes.map(() => 0));
      // What rests past a stop is a fault of the model, which its assembly tells.
      if (!tell || asked.has(id)) check(id, row);
      rows.set(id, row);
    }
    return Object.fromEntries(order.map((id: string) => [id, rows.get(id)!]));

    function miss(
      segments: readonly (string | number)[],
      reason: string,
      value: string | number,
    ): void {
      if (!tell) throw new RangeError(reason);
      tell(segments, reason, value);
    }

    function check(id: string, row: readonly number[]): void {
      for (const [index, axis] of joints.get(id)!.axes.entries()) {
        const x: number = row[index]!;
        const reason: string = `Coordinate outside travel on ${id}.${axis.channel}`;
        // Ratio coupling division or multiplication can overflow to Infinity.
        if (Math.abs(x) === Infinity) throw new RangeError(reason);
        if (
          !axis.range ||
          (x >= axis.range[0] &&
          x <= axis.range[1]) ||
          past.has(reason)
        )
          continue;
        past.add(reason);
        miss([id, index], reason, x);
      }
    }

    function couple(
      edge: IAutoMovieAffordanceCoupling,
      x: number,
      reverse: boolean,
    ): number {
      if (edge.type === "ratio")
        return reverse ? x / edge.ratio : x * edge.ratio;
      const from = reverse ? "follower" : "leader";
      const first = edge.table[0]![from];
      const last = edge.table.at(-1)![from];
      const low: number = Math.min(first, last);
      const high: number = Math.max(first, last);
      const reason: string = `No transmission interval on ${edge.id}`;
      if ((x < low || x > high) && !past.has(reason)) {
        past.add(reason);
        miss([edge.id], reason, x);
      }
      return (reverse ? backward : forward).get(edge)!(
        Math.max(low, Math.min(high, x)),
      );
    }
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
}

/** Hear what is wrong with asked coordinates: where they stand in the state, and why. */
type Tell = (
  segments: readonly (string | number)[],
  reason: string,
  value: string | number | null,
) => void;
