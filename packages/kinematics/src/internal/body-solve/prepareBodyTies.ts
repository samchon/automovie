import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { BodyRow } from "./BodyRow";
import type { IBodySource } from "./IBodySource";
import type { IBodyTie } from "./IBodyTie";

/**
 * Prepare the rows that keep slack ties no longer than they are, one a tie.
 *
 * A tie pulls its two points together along the line between them, and does
 * nothing while they are nearer than its length.
 */
export function prepareBodyTies(ties: readonly IBodyTie[]) {
  const starts = new Map<number, number>();
  let width: number = 0;
  for (const { actors } of ties) for (const { actor, count } of actors) if (!starts.has(actor)) {
    starts.set(actor, width);
    width += count;
  }
  const rows: IBodySource.IRows = { kinds: new Uint8Array(ties.length).fill(Solve.ConstrainedRow.atMost),
    values: new Float64Array(ties.length), slopes: new Float64Array(ties.length * width) };
  const ends = ({ from, to, actors: [first, second] }: IBodyTie): readonly [from: Vector, to: Vector] =>
    [first.pose.point(from.bone, from.local), second.pose.point(to.bone, to.local)];
  /** Metres by which a tie is stretched, below zero while it is slack. */
  const stretched = (tie: IBodyTie): number => V.distance(...ends(tie)) - tie.length;
  const source: IBodySource = {
    columns: [...starts.keys()].map((actor) => ({ type: "change", actor })),
    open: () => rows,
    name: (row) => `${ties[row]!.from.bone}.tie`,
    unit: () => ({ amount: 1 / BodyRow.metre, unit: "m" }),
    read(): void {
      for (const [i, tie] of ties.entries()) rows.values[i] = BodyRow.metre * stretched(tie);
    },
    slope(): void {
      rows.slopes.fill(0);
      for (const [i, tie] of ties.entries()) {
        const { from, to, actors: [first, second] } = tie;
        const [near, far] = ends(tie);
        const away: Vector = V.normalize(V.subtract(far, near));
        first.pose.pointSlope(from.bone, near, V.scale(away, -1), BodyRow.metre, rows.slopes, i * width + starts.get(first.actor)!);
        second.pose.pointSlope(to.bone, far, away, BodyRow.metre, rows.slopes, i * width + starts.get(second.actor)!);
      }
    },
    // The parts turn about their joints, and the direction of the tie counts as fixed.
    bend(forces, matrix): void {
      for (const [i, tie] of ties.entries()) {
        const { from, to, actors: [first, second] } = tie;
        const [near, far] = ends(tie);
        const pull: Vector = V.scale(V.normalize(V.subtract(far, near)), forces[i]!);
        first.pose.pointBend(from.bone, near, pull, -BodyRow.metre, matrix, starts.get(first.actor)! * (width + 1), width);
        second.pose.pointBend(to.bone, far, pull, BodyRow.metre, matrix, starts.get(second.actor)! * (width + 1), width);
      }
    },
  };
  return { source, shares: (): number[] => ties.map((tie) => stretched(tie) / Film.FILM_REFINEMENT) };
}
