import type { AutoMovieGeometryPhysicsGjkTypes as Gjk } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

/** World solids (or an exact analytical signed-distance obstacle) and a speed bound in m/s. */
export interface IClearanceBody {
  readonly id: string;
  readonly times: readonly number[];
  speed(start: number, end: number): number | null;
  read(
    instant: Reader.IInstant,
    sample: Reader.ISample,
  ): readonly Gjk.ISolid[] | null;
  distance?(
    solid: Gjk.ISolid,
    instant: Reader.IInstant,
    sample: Reader.ISample,
  ): { readonly lower: number; readonly upper: number } | null;
}
