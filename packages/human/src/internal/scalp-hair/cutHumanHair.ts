/**
 * Coverage at which a cut keeps as many texels as the hairs cover.
 *
 * @param counts Texels at each of the 256 coverages.
 * @param covered Sum of the coverage of all texels.
 * @returns From zero to one.
 */
export function cutHumanHair(
  counts: ArrayLike<number>,
  covered: number,
): number {
  let cut: number = 255;
  for (
    let kept: number = counts[255]!;
    cut > 1 && kept + counts[cut -
    1]! <= covered;
    kept += counts[--cut]!
  );
  return cut / 255;
}
