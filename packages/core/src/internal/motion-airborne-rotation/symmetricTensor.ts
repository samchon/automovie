/**
 * Reconstruct a symmetric tensor from its packed diagonal and upper triangle.
 */
export function symmetricTensor(y: (i: number) => number): number[][] {
  const xy: number = y(3);
  const xz: number = y(4);
  const yz: number = y(5);
  return [
    [y(0), xy, xz],
    [xy, y(1), yz],
    [xz, yz, y(2)],
  ];
}
