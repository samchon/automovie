/** A cubic's acceleration is affine. Bound its norm by the sum of component maxima. */
export function cubicAcceleration(piece: Float64Array, span: number): number {
  let most: number = 0;
  for (let i: number = 0; i < piece.length; i += 4)
    most += 2 * Math.abs(piece[i + 2]!) + 6 * Math.abs(piece[i + 3]!) * span;
  return most;
}
