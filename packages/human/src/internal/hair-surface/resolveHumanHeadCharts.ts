/**
 * Resolve the charts that carry the forehead and cranial wall.
 *
 * The native realization keeps the whole head on its `trunk`. The generated
 * body carries it on `head.mass`, which continues into a separate `trunk`
 * below the neck, and on the scalp above each ear. Each reader bounds the
 * surface geometrically, so admitting the trunk never adds the generated torso.
 *
 * @param owners Surface owner names by owner index.
 * @returns The owner indices of every present head chart.
 * @throws {Error} When no head chart exists or a name repeats.
 */
export function resolveHumanHeadCharts(
  owners: readonly string[],
): ReadonlySet<number> {
  const charts: Set<number> = new Set();
  for (const name of ["trunk", "head.mass", "head.scalp.left", "head.scalp.right"]) {
    const chart: number = owners.indexOf(name);
    if (chart < 0) continue;
    if (owners.lastIndexOf(name) !== chart)
      throw new Error(`Expected one head surface owner named ${name}.`);
    charts.add(chart);
  }
  if (charts.size === 0)
    throw new Error("Expected a head surface owner, either trunk or head.mass.");
  return charts;
}
