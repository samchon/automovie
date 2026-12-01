/*
 * The share of the way from a value to the nearer edge of its name's cell an
 * offset may reach (provisional, checked by
 * `test_motion_compose_variation_named`).
 */
const HUMAN_VARIATION_DRAW_MARGIN: number = 0.8;

/*
 * The cell rule: `MARGIN` of the distance from a value to the nearer edge of
 * the cell of the name nearest it.
 *
 * A cell's edge is the midpoint with the neighbouring name. The first and the
 * last name, which have one neighbour, take the same distance on their open
 * side.
 * Parameter names: The values of an axis's names, in the axis's unit.
 * Parameter value: The value.
 * Returns: The bound, in the axis's unit; 0 when the value lies on or past an
 * edge.
 */
export function humanVariationDrawCell(names: readonly number[], value: number): number {
  const sorted: number[] = [...names].sort((a: number, b: number) => a - b);
  let nearest: number = 0;
  for (let i: number = 1; i < sorted.length; ++i)
    if (Math.abs(sorted[i]! - value) < Math.abs(sorted[nearest]! - value))
      nearest = i;
  const name: number = sorted[nearest]!;
  const below: number | undefined =
    nearest > 0 ? (name - sorted[nearest - 1]!) / 2 : undefined;
  const above: number | undefined =
    nearest < sorted.length - 1
      ? (sorted[nearest + 1]! - name) / 2
      : undefined;
  const low: number = name - (below ?? above ?? 0);
  const high: number = name + (above ?? below ?? 0);
  return Math.max(0, HUMAN_VARIATION_DRAW_MARGIN * Math.min(value - low, high - value));
}
