/**
 * One name for expressions that act together, whatever their order.
 *
 * @param names The names of the expressions.
 */
export function nameHumanMixture(names: readonly string[]): string {
  return [...names].sort((a: string, b: string): number => a < b ? -1 : a > b ? 1 : 0).join(
    " ",
  );
}
