import type {
  AutoMovieModelMaterial,
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { ISpokedWheelBuild } from "./ISpokedWheelBuild";

/**
 * One spoked wheel and where it turns.
 *
 * @template D The family's dimensions.
 */
export interface ISpokedWheel<D extends string> {
  /**
   * Id of the tyre; the rim, the hub and the spokes are `<id>-rim`, `<id>-hub` and
   * `<id>-spoke` with their numbers unless `names` gives others.
   */
  id: string;

  /** The ids of the hub and of a spoke, where a family has its own. */
  names?: { hub?: string; spoke?: string };

  /** The wheel's middle, `+Y` along its axle. */
  at: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, D>;

  /** Radius over the tyre, metres. */
  radius: IAutoMovieModelDeclaration.IBind<number, D>;

  /** How it is built. */
  build: ISpokedWheelBuild<IAutoMovieModelDeclaration.IBind<number, D>>;

  /** Its look and what each part is made of, relative to the model's other parts. */
  finish: {
    tyre: { color: string; density?: number; surface?: AutoMovieModelMaterial };
    rim: { color: string; density?: number };
    spoke: { color: string; density?: number };
  };
}
