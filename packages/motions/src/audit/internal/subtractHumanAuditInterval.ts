/*
 * Film intervals less one interval: each piece cut at the removed interval's
 * ends, its part before the `start` and its part after the `end` kept where
 * they are of positive length (`solvedHumanAuditSpans.unsolved`, which removes
 * each span a solved window owns).
 * Parameter pieces: The intervals, film seconds, in order.
 * Parameter removed: The removed interval, film seconds.
 * Returns: What is left, in order.
 */
export function subtractHumanAuditInterval(
  pieces: readonly subtractHumanAuditInterval.IInterval[],
  removed: subtractHumanAuditInterval.IInterval,
): subtractHumanAuditInterval.IInterval[] {
  return pieces.flatMap(
    ({
      start,
      end,
    }: subtractHumanAuditInterval.IInterval): subtractHumanAuditInterval.IInterval[] =>
      [
        { start, end: Math.min(end, removed.start) },
        { start: Math.max(start, removed.end), end },
      ].filter(
        (piece: subtractHumanAuditInterval.IInterval): boolean =>
          piece.end > piece.start,
      ),
  );
}

/*
 * Companion types of subtractHumanAuditInterval.
 */
export namespace subtractHumanAuditInterval {
  /*
   * An interval, film seconds.
   */
  export interface IInterval {
    /*
     * Its first second.
     */
    start: number;

    /*
     * Where it ends, out of it.
     */
    end: number;
  }
}

