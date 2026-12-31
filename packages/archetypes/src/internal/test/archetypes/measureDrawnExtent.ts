import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieModel, IAutoMovieModelProducts } from "@automovie/interface";

/**
 * Compare the visible drawing of a part with its physical extent, which it follows to within
 * 3 percent of the size of the part on each axis.
 *
 * @returns The extent of the drawing, `null` where nothing of it is visible, and each miss.
 */
export function measureDrawnExtent(
  plain: IAutoMovieModelProducts.IExtent,
  appearance: IAutoMovieModel,
): {
  readonly drawn: IAutoMovieModelProducts.IExtent | null;
  readonly misses: readonly string[];
} {
  const hidden = new Set(appearance.materials.filter((m) => m.opacity === 0).map((m) => m.id));
  const visible = appearance.parts.filter((p) => p.material === null || !hidden.has(p.material));
  if (visible.length === 0) return { drawn: null, misses: ["it has no visible drawing"] };
  const drawn = AutoMovieGeometryModel.restExtent(visible);
  const misses: string[] = [];
  for (const axis of ["x", "y", "z"] as const) {
    const reach = 0.03 * (plain.max[axis] - plain.min[axis]);
    for (const end of ["min", "max"] as const) {
      const missed = Math.abs(drawn[end][axis] - plain[end][axis]);
      if (missed <= reach) continue;
      const witness = visible.find((part) =>
        AutoMovieGeometryModel.restExtent([part])[end][axis] === drawn[end][axis])?.id;
      misses.push(
        `it is drawn ${missed} m off at its ${end} ${axis}: ${plain[end][axis]} to ` +
        `${witness} ${drawn[end][axis]} (limit ${reach})`,
      );
    }
  }
  return { drawn, misses };
}
