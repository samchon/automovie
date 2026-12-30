/**
 * Continue a periodic family of meridians to another anatomical section.
 * Unwrap both sections from the same landmark. Choosing a separate shortest
 * turn at each sample can wind one strip around the entire limb.
 */
export function transportHumanColumns(
  from: Float64Array,
  to: Float64Array,
  period: number,
): Float64Array {
  const travel: Float64Array = new Float64Array(from.length);
  let previous: number = 0;
  for (let i: number = 0; i < from.length; ++i) {
    const turn: number = to[i]! - from[i]!;
    previous = turn - period * Math.round((turn - previous) / period);
    travel[i] = previous;
  }
  return travel;
}
