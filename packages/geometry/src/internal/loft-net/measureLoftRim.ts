import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftRimLine } from "./ILoftRimLine";
import type { ILoftRimMeeting } from "./ILoftRimMeeting";
import { shareLoftHolds } from "./shareLoftHolds";

/**
 * Measure the way along a rim through the lines of its crossings.
 *
 * Between two crossings that lie apart, the lines between theirs are looked at as well. The net
 * measures its own rim this way and so does every rim that it is carried to, for a bend that is
 * measured by its chord on one of them only would shift the crossings of a rim that never moved.
 *
 * @param lines Line of each crossing, and where the skins meet there if that is known already.
 * @param leave Find where the skins meet on a line, or null where they do not, from a cell of the other part near it. A line between two others is told where these leave the part.
 * @param far Longest way between two lines that are looked at.
 * @param same Whether a crossing meets where it did before. Where all do, no line between them is looked at.
 * @returns Null where a line does not come out, for then the rim does not go round.
 */
export function measureLoftRim({ lines, closed, leave, far, same, between }: {
  readonly lines: readonly (Omit<ILoftRimLine, "met"> & { readonly cell: number; readonly met: ILoftRimMeeting | null })[];
  readonly closed: boolean;
  readonly leave: (
    along: number,
    turn: number,
    cell: number,
    holds?: readonly [number, number],
    beside?: readonly [ILoftPlace, ILoftPlace],
  ) => ILoftRimMeeting | null;
  readonly far: number;
  /** Follow an intersection in space when it cannot be sampled in order of bearing. */
  readonly between?: ((
    from: ILoftRimMeeting, to: ILoftRimMeeting, holds: readonly [number, number] | undefined, share: number,
  ) => ILoftRimMeeting | null) | undefined;
  readonly same?: ((met: ILoftRimMeeting, i: number) => boolean) | undefined;
}): {
  readonly still: boolean;
  /** Lines of the crossings. A closed rim ends with its first one again, turned on. */
  readonly known: readonly ILoftRimLine[];
  /** The known lines and those between them. */
  readonly looked: readonly ILoftRimLine[];
  /** Way along the rim to each line that was looked at. */
  readonly reached: readonly number[];
  /** Places of the known lines among those that were looked at. */
  readonly marks: readonly number[];
} | null {
  const known: ILoftRimLine[] = [];
  for (const { along, turn, cell, holds, met: given } of lines) {
    const last: ILoftRimLine | undefined = known.at(-1);
    const met: ILoftRimMeeting | null = given ?? leave(along, turn, cell, holds);
    if (!met) return null;
    known.push({
      along,
      met,
      holds,
      turn: last ? last.turn + (turn - last.turn) - Math.round(turn - last.turn) : turn,
    });
  }
  const still: boolean = same !== undefined && known.every(({ met }, i) => same(met, i));
  if (closed) {
    const [first, last] = [known[0]!, known.at(-1)!];
    known.push({
      ...first,
      turn: last.turn + (first.turn - last.turn) - Math.round(first.turn - last.turn),
    });
  } else {
    // An open rim parameterized by `turn` must advance along one direction;
    // travelling more than `far` in both `+turn` and `-turn` means the rim
    // folds back across the same meridians where `leave(turn)` is multi-valued.
    let positiveWay: number = 0;
    let negativeWay: number = 0;
    for (let i: number = 1; i < known.length; ++i) {
      const prev: ILoftRimLine = known[i - 1]!;
      const next: ILoftRimLine = known[i]!;
      const dt: number = next.turn - prev.turn;
      if (dt > 0) positiveWay += apart(prev.met, next.met);
      else if (dt < 0) negativeWay += apart(prev.met, next.met);
    }
    if (positiveWay > far && negativeWay > far) return null;
  }

  const looked: ILoftRimLine[] = [known[0]!];
  const reached: number[] = [0];
  const marks: number[] = [0];
  const visit = (to: ILoftRimLine, depth: number): boolean => {
    const from: ILoftRimLine = looked.at(-1)!;
    const way: number = apart(from.met, to.met);
    if (way > far && !still) {
      // A curved path can take two subdivisions to halve the distance between its ends.
      if (depth >= (between ? 2 * DEPTH : DEPTH)) return false;
      const turn: number = (from.turn + to.turn) / 2;
      const holds = shareLoftHolds(from, to, 0.5);
      const met: ILoftRimMeeting | null = between
        ? between(from.met, to.met, holds, 0.5)
        : leave(to.along, turn, to.met.places[1].cell, holds, [from.met.places[0], to.met.places[0]]);
      if (!met) return false;
      return visit({ along: to.along, turn, met, holds }, depth + 1)
        && visit(to, depth + 1);
    }
    looked.push(to);
    reached.push(reached.at(-1)! + way);
    return true;
  };
  for (const line of known.slice(1)) {
    if (!visit(line, 0)) return null;
    marks.push(looked.length - 1);
  }
  return { still, known, looked, reached, marks };
}

/** Most halvings between two lines. ESTIMATE: a sixty-fourth of their gap, where the rest is a jump of the rim and no slope. */
const DEPTH: number = 6;

const apart = (
  { at: [a, b, c] }: ILoftRimMeeting,
  { at: [x, y, z] }: ILoftRimMeeting,
): number => hypotBinary64(a - x, b - y, c - z);
