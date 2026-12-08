/**
 * Check the numeric range of a world-driver influence.
 *
 * Zero and one are admitted. Values outside that interval throw with the
 * supplied driver label.
 */
export function validateInfluence(label: string, influence: number): void {
  if (influence < 0 || influence > 1)
    throw new Error(
      `world driver ${label} influence must be between 0 and 1, but was ${influence}`,
    );
}
