import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/** Places shared grip and stacking frames on small tabletop objects. */
export namespace TabletopStack {
  /**
   * The shared tabletop contact ids: `grip`, a precision pinch at the upper
   * face's centre with `+Y` up; `base`, an unrotated socket at the underside's
   * centre, the model's origin; and `top`, an unrotated socket at the upper
   * face's centre that another piece's `base` stacks on.
   */
  export type Contact = "grip" | "base" | "top";

  /**
   * Add the stacking and pickup frames on a prop centred at its underside.
   *
   * The two sockets face up at Y zero and the model's full height. The
   * precision pinch is centred on the upper face.
   *
   * @param builder The tabletop prop whose underside is the origin.
   * @param height Height of its upper face above the underside, in metres.
   * @param aperture Width the fingertips close across, in metres.
   */
  export function contacts<Id extends string, D extends string>(
    builder: AutoMovieArchetypeBuilder<Contact | Id, D>,
    height: number,
    aperture: number,
  ): void {
    builder.affordance({
      id: "grip",
      kind: "handle",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(0, height, 0),
        AutoMovieEngineVector3.create(0, 1, 0),
        AutoMovieEngineVector3.create(1, 0, 0),
      ),
      extent: null,
      grip: "precision",
      aperture,
      length: aperture,
    });
    builder.affordance({
      id: "base",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, 0, 0),
      ),
      extent: null,
    });
    builder.affordance({
      id: "top",
      kind: "socket",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, 0),
      ),
      extent: null,
    });
  }
}
