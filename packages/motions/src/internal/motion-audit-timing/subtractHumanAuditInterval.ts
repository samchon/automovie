import type { IHumanAuditInterval } from "./IHumanAuditInterval";

/** Keep positive-length intervals on either side of the one removed. */
export function subtractHumanAuditInterval(
  pieces: readonly IHumanAuditInterval[],
  removed: IHumanAuditInterval,
): IHumanAuditInterval[] {
  return pieces.flatMap(
    ({
      start,
      end,
    }: IHumanAuditInterval): IHumanAuditInterval[] =>
      [
        { start, end: Math.min(end, removed.start) },
        { start: Math.max(start, removed.end), end },
      ].filter(
        (piece: IHumanAuditInterval): boolean =>
          piece.end > piece.start,
      ),
  );
}
