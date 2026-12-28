import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentSolver,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

/** Keep overrides in triangle order, before stitching combines panel rows. */
export function carriedPanelFabrics(
  pattern: IAutoMovieGarmentPattern,
  { panels, indices }: IAutoMovieGarmentTopology,
): readonly IAutoMovieGarmentSolver.IPanel[] | undefined {
  const byName = new Map<string, IAutoMovieGarmentFabric>();
  for (const { id, fabric } of pattern.panels)
    if (fabric) byName.set(id, structuredClone(fabric));
  if (!byName.size) return undefined;
  const runs: IAutoMovieGarmentSolver.IPanel[] = [];
  for (let i = 0; i < indices.length;) {
    const id: string = panels[indices[i]!]!;
    const first: number = i;
    do i += 3;
    while (i < indices.length && panels[indices[i]!] === id);
    const fabric = byName.get(id);
    if (fabric) runs.push({ from: first / 3, count: (i - first) / 3, fabric });
  }
  return runs.length ? runs : undefined;
}
