import type { AutoMovieCoreMotionRotorcraft } from "@automovie/core";
import type { IAutoMovieEntity } from "@automovie/interface";

/** A single-rotor craft descending on the authored film clock. */
export interface IAutorotation<Link extends string> {
  /** The craft with +Y along its rotor shaft at rest. */
  entity: IAutoMovieEntity<Link>;

  /** The independent continuous blade link turning about body +Y. */
  rotor: NoInfer<Link>;

  /** The entry and the flare, cushion and touchdown keys in film seconds. */
  descent: AutoMovieCoreMotionRotorcraft.IAutorotation;
}
