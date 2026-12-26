import type { IContactWait } from "./IContactWait";
import type { IPiece } from "./IPiece";

/**
 * Let what goes to a contact wait for the movement of its target up to the last second at
 * which it can arrive, and what stands behind the contact for what goes there.
 *
 * A wait that would close a ring is left out: the target then hangs on the one that goes
 * before the contact, or both go to each other.
 *
 * @param needs For each piece those before it. The waits are added.
 */
export function waitForContacts(
  pieces: readonly IPiece[],
  needs: readonly Set<number>[],
  waits: readonly IContactWait[],
): void {
  for (const { from, to, goers, behind } of waits) {
    for (const { reader, body } of goers) {
      const target: number = pieces.findIndex(
        (one: IPiece): boolean => one.body === body && one.start <= to && (one.end >= to || isLast(one)) && (one.start < to || one.isFirst),
      );
      for (const goer of goingOf(reader, from, to)) wait(goer, target);
    }
    const last: readonly number[] = Array.from(
      new Set<number>(goers.map(({ reader }): number => reader)),
      (reader: number): number => goingOf(reader, from, to).at(-1) ?? -1,
    );
    for (const { body, second } of behind)
      pieces.forEach((one: IPiece, piece: number): void => {
        if (one.body === body && one.start <= second && second <= one.end)
          for (
          const goer of
          last
        )
          wait(piece, goer);
      });
  }

  /** The pieces of a body between its leaving and its last arrival, in order of time. */
  function goingOf(body: number, from: number, to: number): readonly number[] {
    return Array.from(pieces.keys()).filter(
      (piece: number): boolean => pieces[piece]!.body === body && pieces[piece]!.end > from && pieces[piece]!.start < to,
    );
  }

  function isLast({ body, end }: IPiece): boolean {
    return pieces.some((one: IPiece): boolean => one.body === body && one.end > end) ===
      false;
  }

  function wait(piece: number, before: number): void {
    if (piece !== before && before >= 0 && isBehind(before, piece) === false)
      needs[piece]!.add(before);
  }

  /** Whether a piece needs another one, at once or through others. */
  function isBehind(piece: number, other: number): boolean {
    const seen: Set<number> = new Set<number>([piece]);
    for (const one of seen) {
      if (needs[one]!.has(other)) return true;
      for (const need of needs[one]!) seen.add(need);
    }
    return false;
  }
}
