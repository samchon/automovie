import type { IAutoMovieHumanHeadPrior } from "@automovie/interface";

/**
 * Intersect the posterior ramus through the tragion with the lower border
 * through menton. The tragion is a soft-tissue proxy for the joint, so this
 * estimates the sagittal site independently of the measured jaw breadth.
 */
export function humanHeadGonion(
  menton: [number, number],
  tragion: [number, number],
  mandible: IAutoMovieHumanHeadPrior.IMandible,
  sex: number,
): [number, number] {
  function angle(row: readonly number[]): number {
    return ((row[0]! + row[1]! * sex) * Math.PI) / 180;
  }
  const plane: number = angle(mandible.plane);
  const gonial: number = angle(mandible.angle);
  const ramus: number = gonial - plane;
  const length: number = (
    (menton[0] - tragion[0]) * Math.sin(ramus) +
    (tragion[1] - menton[1]) * Math.cos(ramus)
  ) / Math.sin(gonial);
  // Detects division overflow when sin(gonial) approaches zero.
  if (length <= 0 || length === Infinity)
    throw new Error("The mandibular border cannot reach the ramus");
  return [
    menton[0] - length * Math.cos(plane),
    menton[1] + length * Math.sin(plane),
  ];
}
