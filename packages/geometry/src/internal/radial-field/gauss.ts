/*
 * Four-node rule integrates the supported edge polynomials of degree at most
 * six.
 */
export function gauss(
  read: (t: number) => number,
  lo: number,
  hi: number,
): number {
  const middle: number = (lo + hi) / 2;
  const half: number = (hi - lo) / 2;
  return (
    half *
    (0.3478548451374538 *
      (read(middle - half * 0.8611363115940526) +
        read(middle + half * 0.8611363115940526)) +
      0.6521451548625461 *
        (read(middle - half * 0.3399810435848563) +
          read(middle + half * 0.3399810435848563)))
  );
}
