import { roundingBound } from "../scalar-arithmetic/roundingBound";
import type { IHangingStretch } from "./IHangingStretch";
import type { ILineContact } from "./ILineContact";
import type { ILineCourse } from "./ILineCourse";
import type { ILineStop } from "./ILineStop";
import type { ITautLine } from "./ITautLine";
import { cornerMiss } from "./cornerMiss";
import { hangSupportedSpan } from "./hangSupportedSpan";
import { relayContacts } from "./relayContacts";
import { tautLine } from "./tautLine";

/**
 * Lay a line along its stops, tight or hanging, without drawing it.
 *
 * What it is longer than its tight path hangs in the free stretches that `hangs` counts
 * from the first end, or in all of them, shared by their tight length. A stretch spends
 * its share on both the hanging curve and any further contact with the guides.
 *
 * Where the arc that the slack adds turns off the tight one, the tight arcs are laid again
 * towards the places that the line now leaves, until it lies within a sixteenth of the tolerance
 * of the shortest way over each body.
 *
 * @param length Its length, metres, or `null` for one that is always tight.
 * @param within Greatest distance of a drawn edge from the line, metres.
 */
export function layCourse(
  stops: readonly ILineStop[], length: number | null, within: number, hangs?: readonly number[],
): ILineCourse {
  const { length: taut, pieces }: ITautLine = tautLine(stops);
  if (length === null || length <= taut) return { taut, pieces };
  const free: number[] = [];
  const named: number[] = [];
  let ordinal: number = 0;
  pieces.forEach((piece, i) => {
    if (piece.type !== "span") return;
    const isNamed: boolean = !hangs || hangs.includes(ordinal);
    ++ordinal;
    if (piece.length <= 0) return;
    free.push(i);
    if (isNamed) named.push(i);
  });
  const loose: ReadonlySet<number> = new Set(named.length > 0 ? named : free);
  let share: number = 0;
  for (const i of loose) share += pieces[i]!.length;
  if (share <= 0) return { taut, pieces };

  const more: number = length - taut;
  const tolerance: number = Math.max(within / 16, roundingBound(16, length));
  let route: ITautLine["pieces"] = pieces;
  let laid: readonly ILineCourse["pieces"][] = hang(route);
  let misses: readonly number[] = missesOf(laid);
  let miss: number = Math.max(0, ...misses);
  // Each round that is kept halves the miss at least, so the rounds end.
  while (miss > tolerance) {
    const moved: ITautLine["pieces"] = relayContacts(route, laid);
    const next: readonly ILineCourse["pieces"][] = hang(moved);
    const left: readonly number[] = missesOf(next);
    const most: number = Math.max(0, ...left);
    if (most > miss / 2 || next.some((row, i) => isMisordered(row) && !isMisordered(laid[i]!)))
      break;
    route = moved;
    laid = next;
    misses = left;
    miss = most;
  }
  return {
    taut,
    pieces: laid.flatMap((row, i) =>
      misses[i]! <= tolerance
        ? row
        : row.map((piece) =>
            piece.type === "hanging" ? { ...piece, unmet: piece.unmet ?? "contact" } : piece,
          ),
    ),
  };

  /** Hang the loose stretches of a route in the length that its other pieces leave. */
  function hang(route: ITautLine["pieces"]): readonly ILineCourse["pieces"][] {
    // What the other pieces are longer than in the tight line goes off the slack.
    let slack: number = more;
    route.forEach((piece, i) => {
      if (!loose.has(i)) slack -= piece.length - pieces[i]!.length;
    });
    return route.map((piece, i): ILineCourse["pieces"] => {
      if (piece.type === "contact" || !loose.has(i)) return [piece];
      const before = route[i - 1];
      const after = route[i + 1];
      const told: IHangingStretch.Unmet[] = [];
      const sections = hangSupportedSpan(
        piece,
        pieces[i]!.length * (1 + slack / share),
        within,
        before?.type === "contact" ? before : undefined,
        after?.type === "contact" ? after : undefined,
        (unmet) => told.push(unmet),
      );
      return sections.map((section) =>
        "type" in section
          ? section
          : { type: "hanging", span: section, unmet: told[0] ?? null },
      );
    });
  }

  /** How far the line bends on the bodies beside each loose stretch, metres. */
  function missesOf(laid: readonly ILineCourse["pieces"][]): readonly number[] {
    const misses: number[] = laid.map(() => 0);
    pieces.forEach((piece, i) => {
      if (piece.type !== "contact") return;
      // The slack adds an arc on either side of the tight one, and all three are one way.
      const arcs: readonly ILineContact[] = [laid[i - 1]!.at(-1)!, ...laid[i]!, laid[i + 1]![0]!].filter(
        (each): each is ILineContact => each.type === "contact",
      );
      const bend: number = cornerMiss(arcs);
      for (const beside of [i - 1, i + 1])
        if (loose.has(beside)) misses[beside] = Math.max(misses[beside]!, bend);
    });
    return misses;
  }
}

function isMisordered(row: ILineCourse["pieces"]): boolean {
  return row.some((piece) => piece.type === "hanging" && piece.unmet === "order");
}
