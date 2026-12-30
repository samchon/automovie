import type { IContactWait } from "./IContactWait";
import type { IPiece } from "./IPiece";
import { prepareStretchPieces } from "./prepareStretchPieces";

/**
 * Let what goes to a contact wait for the movement of its target up to the last second at
 * which it can arrive, and what stands behind the contact for what goes there.
 *
 * A wait that would close a ring is left out: the target then hangs on the one that goes
 * before the contact, or both go to each other.
 *
 * @param pieces The pieces, those of one body in order of time.
 * @param needs For each piece those before it. The waits are added.
 */
export function waitForContacts(
  pieces: readonly IPiece[],
  needs: readonly Set<number>[],
  waits: readonly IContactWait[],
  prepared?: ReturnType<typeof prepareStretchPieces>,
): void {
  if (waits.length === 0) return;
  const indexed: ReturnType<typeof prepareStretchPieces> = prepared ?? prepareStretchPieces(pieces);
  for (const { from, to, goers, behind } of waits) {
    /** The pieces of each body that goes there between its leaving and its last arrival. */
    const going: Map<number, readonly number[]> = new Map();
    for (const { reader, body } of goers) {
      if (!going.has(reader))
        going.set(reader, indexed.of(reader).filter((piece) => pieces[piece]!.end > from && pieces[piece]!.start < to));
      const target: number | undefined = indexed.at(body, to, true);
      if (target !== undefined)
        for (const goer of going.get(reader)!) wait(goer, target);
    }
    for (const { body, second } of behind)
      for (const piece of indexed.of(body))
        if (pieces[piece]!.start <= second && second <= pieces[piece]!.end)
          for (const own of going.values())
            if (own.length > 0) wait(piece, own.at(-1)!);
  }

  function wait(piece: number, before: number): void {
    if (piece !== before && !isBehind(before, piece)) needs[piece]!.add(before);
  }

  /** Whether a piece needs another one, at once or through others. */
  function isBehind(piece: number, other: number): boolean {
    const seen: Set<number> = new Set([piece]);
    for (const one of seen) {
      if (needs[one]!.has(other)) return true;
      for (const need of needs[one]!) seen.add(need);
    }
    return false;
  }
}
