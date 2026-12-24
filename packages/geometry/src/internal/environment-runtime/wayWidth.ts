import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { supportArea } from "./supportArea";

/**
 * The least level size, across a line, of the sites on it, or `null` where none of them
 * has an area. A leg straight up has no side, so nothing is read across it.
 *
 * @param line Its points in the model's space, with the site at which each one lies.
 */
export function wayWidth(
  line: readonly { readonly place: IAutoMovieVector3; readonly site: string | null }[],
  { scene }: IEnvironmentInput.IModel,
): number | null {
  const sizes: number[] = line.slice(1).flatMap((end, i) => {
    const start = line[i]!;
    const dx: number = end.place.x - start.place.x;
    const dz: number = end.place.z - start.place.z;
    const run: number = hypotBinary64(dx, dz);
    if (run === 0) return [];
    return [start, end].flatMap(({ site }) => {
      const found = scene.affordances?.find(({ id }) => id === site);
      const area = found ? supportArea(found) : null;
      if (!area) return [];
      const across: number[] = area.outline.map(preparePoint(area.frame))
        .map(({ x, z }) => (x * dz - z * dx) / run);
      return [Math.max(...across) - Math.min(...across)];
    });
  });
  return sizes.length ? Math.min(...sizes) : null;
}
