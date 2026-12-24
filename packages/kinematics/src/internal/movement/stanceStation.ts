/**
 * Centre the stance between the most forward and rearward of the trunk
 * attachment, proximal pivot and resting foot. This minimises the largest
 * longitudinal excursion from those landmarks over a symmetric step.
 */
export function stanceStation(
  attachment: number,
  pivot: number,
  foot: number,
): number {
  return (Math.min(attachment, pivot, foot) +
    Math.max(attachment, pivot, foot)) /
    2;
}
