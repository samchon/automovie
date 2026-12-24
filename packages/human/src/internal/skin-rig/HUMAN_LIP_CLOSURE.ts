/**
 * How the two lips share the way to each other.
 *
 * `upper` is the upper lip's share of the lips' own closing travel. Thirty
 * healthy adults closed "Bob" by 2.22 mm with the upper lip and by 6.91 mm with
 * the lower lip less its jaw. `cross` is the crossing in metres that a mixture
 * of two expressions may keep. ESTIMATE: half a millimetre lies under the red
 * of the other lip, where no one sees it.
 *
 * @reference J. E. Huber and B. Chandrasekaran, J. Speech Lang. Hear. Res. 49,
 *   2006, 1368-1379, doi:10.1044/1092-4388(2006/098): table 2, the closing
 *   displacements.
 */
export const HUMAN_LIP_CLOSURE = {
  upper: 2.22 / (2.22 + 6.91),
  cross: 0.0005,
} as const;
