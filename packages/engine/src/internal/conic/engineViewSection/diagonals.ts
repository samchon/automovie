import type { IAutoMovieQuarters, IAutoMovieViewConic, IAutoMovieViewSection } from "@automovie/interface";
import { AutoMovieEngineViewConic } from "../../../geometry/AutoMovieEngineViewConic";

/*
 * The source radius toward each box corner. A failed source or an unread
 * ray keeps the bare zero, since a faulted section is still published with
 * its `fault` diagnostic.
 */
export function diagonals(
  section: IAutoMovieViewSection.ISection,
): IAutoMovieQuarters<number> {
  const e: IAutoMovieQuarters<number> = section.box.extents;
  return [0, 1, 2, 3].map((q: number): number => {
    const ray: IAutoMovieViewConic.IRay | null =
      AutoMovieEngineViewConic.read(
        section.conics,
        section.guides[q]!.angle + Math.atan2(e[(q + 1) % 4]!, e[q]!),
      );
    return ray === null ? 0 : ray.radial[0];
  }) as IAutoMovieQuarters<number>;
}
