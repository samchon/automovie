import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IPlayedMoment } from "../staged-motion/IPlayedMoment";

/** The selected bodies and the relations of one section, at one second and side. */
export interface IFrameReading {
  readonly sweeps: readonly (AutoMovieKinematicsTreeSweep.ISweep | null)[];
  readonly relations: Int32Array;
  readonly played?: IPlayedMoment;
}
