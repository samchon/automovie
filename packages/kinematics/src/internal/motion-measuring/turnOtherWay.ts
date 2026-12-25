/**
 * The other rotation vector of the same rotation, which turns the other way round, in
 * radians. A vector of length 0 has none and is returned.
 */
export function turnOtherWay(vector: Float64Array): Float64Array {
  const angle: number = Math.sqrt(
    vector[0]! * vector[0]! + vector[1]! * vector[1]! + vector[2]! * vector[2]!,
  );
  return angle === 0
    ? vector
    : vector.map(
        (value: number): number => (value * (angle - 2 * Math.PI)) / angle,
      );
}
