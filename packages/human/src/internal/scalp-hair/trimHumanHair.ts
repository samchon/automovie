/**
 * Cut a hair that has grown past its length, as scissors do.
 *
 * A comb, a tuft and the skin under a hair bend it after its length is set, and
 * every bend makes its way longer. The hair keeps its way and ends where its
 * length is spent, with its points spread evenly again.
 *
 * @param points Place of every point of one hair, three numbers each. Receives
 *   the new places.
 * @param length Longest way from the root to the tip, metres.
 */
export function trimHumanHair(points: Float64Array, length: number): void {
  const last: number = points.length / 3 - 1;
  const passed: Float64Array = new Float64Array(last + 1);
  for (let k: number = 1; k <= last; ++k)
    passed[k] = passed[k - 1]! + Math.hypot(
      points[3 * k]! - points[3 * k - 3]!, points[3 * k + 1]! - points[3 * k - 2]!, points[3 * k + 2]! - points[3 * k - 1]!,
    );
  if (passed[last]! <= length) return;
  const own: Float64Array = points.slice();
  let from: number = 0;
  for (let k: number = 1; k <= last; ++k) {
    const place: number = length * k / last;
    while (passed[from + 1]! < place) ++from;
    const share: number = (place -
      passed[from]!) /
      (passed[from +
      1]! -
      passed[from]!);
    for (let axis: number = 0; axis < 3; ++axis)
      points[3 * k +
        axis] =
        (1 -
        share) * own[3 * from +
        axis]! + share * own[3 * from +
        3 +
        axis]!;
  }
}
