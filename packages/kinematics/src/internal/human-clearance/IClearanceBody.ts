import type { AutoMovieGeometryPhysicsGjkTypes as Gjk } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

/** World solids and a bound on the speed of every material point in m/s. */
export interface IClearanceBody {
  readonly id: string;
  readonly times: readonly number[];
  speed(start: number, end: number): number | null;
  read(instant: Reader.IInstant, sample: Reader.ISample): readonly Gjk.ISolid[] | null;
}
