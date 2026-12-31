import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { IJointPart } from "../least-work/IJointPart";
import { cutJoints } from "../least-work/cutJoints";
import type { IStatedTie } from "./IStatedTie";

/**
 * Split a coordinate pawl at the turns of its slack, not of the individual wheels.
 * A sum is cubic between consecutive knots of all its members. A member with no
 * piece stands at its starting value and contributes nothing to the derivative.
 */
export function catchTurns(
  pieces: readonly IAutoMovieResolvedPieces[],
  { members }: IStatedTie,
  law: IAutoMovieResolvedRig.ISum,
  interval: IAutoMovieMotionInterval,
  until: number,
  knots: Set<number>,
  cuts: Set<number>,
): void {
  const terms: { factor: number; parts: readonly IJointPart[]; next: number }[] = [];
  for (const [slot, coordinate] of law.coordinates.entries()) {
    const member = members[coordinate]!;
    const factor: number = law.factors[slot]!;
    if (member.type !== "coordinate" || factor === 0) continue;
    const { body, coordinates } = member.use;
    const parts = cutJoints(pieces, body, [...coordinates], interval)
      .filter((part) => part.start < until)
      .sort((a, b) => a.start - b.start);
    for (const { start, end } of parts) {
      knots.add(start);
      knots.add(end);
    }
    terms.push({ factor, parts, next: 0 });
  }
  const borders: number[] = [...knots].sort((a, b) => a - b);
  const sum: Float64Array = new Float64Array(4);
  const shifted: Float64Array = new Float64Array(4);
  for (let index: number = 1; index < borders.length; ++index) {
    const start: number = borders[index - 1]!;
    if (start >= until) break;
    sum.fill(0);
    for (const term of terms) {
      while (term.next < term.parts.length && term.parts[term.next]!.end <= start)
        ++term.next;
      const part: IJointPart | undefined = term.parts[term.next];
      if (part === undefined || part.start > start) continue;
      for (const curve of part.read().curves) {
        AutoMovieGeometryCubicPieceOperations.restartCubicPiece(shifted, 0, curve, 0, start - part.start);
        for (let power: number = 1; power < 4; ++power)
          sum[power]! += term.factor * shifted[power]!;
      }
    }
    for (const turn of AutoMovieGeometryCubicPieceOperations.cubicTurns(sum, 0, 0, borders[index]! - start))
      cuts.add(start + turn);
  }
}
