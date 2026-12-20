import { smootherstepJet } from "../unit-step/smootherstepJet";

/** The positive deficit and its two derivatives through the soft onset. */
export function raiseSolidBlendGuidePositive(
  deficit: number,
  width: number,
): [number, number, number] {
  if (deficit >= width) return [deficit, 1, 0];
  const t: number = deficit / width;
  const [weight, first, second] = smootherstepJet(t);
  return [
    deficit * weight,
    weight + t * first,
    (2 * first + t * second) / width,
  ];
}
