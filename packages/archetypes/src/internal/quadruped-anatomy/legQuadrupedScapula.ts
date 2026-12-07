/**
 * The leg of a right triangle; zero when the side reaches the hypotenuse,
 * which callers bound beforehand.
 */
export function legQuadrupedScapula(hypotenuse: number, side: number): number {
  return Math.sqrt(Math.max(0, hypotenuse * hypotenuse - side * side));
}
