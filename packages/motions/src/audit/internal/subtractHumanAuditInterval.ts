/*
 * Film intervals less one interval: each piece cut at the removed interval's
 * ends, its part before `from` and its part after `to` kept where they are of
 * positive length (`solvedHumanAuditSpans.unsolved`, which removes each span a
 * solved window owns).
 * Parameter pieces: The intervals, each a first and last film second, in order.
 * Parameter from: The removed interval's first film second.
 * Parameter to: The removed interval's last film second.
 * Returns: What is left, in order.
 */
export function subtractHumanAuditInterval(
  pieces: readonly (readonly [number, number])[],
  from: number,
  to: number,
): (readonly [number, number])[] {
  return pieces.flatMap(
    ([
      a,
      b,
    ]: readonly [number, number]): (readonly [number, number])[] => {
      const before: readonly [number, number] = [
        a,
        Math.min(b, from),
      ];
      const after: readonly [number, number] = [Math.max(a, to), b];
      return [before, after].filter(
        ([c, d]: readonly [number, number]): boolean => d > c,
      );
    },
  );
}

