import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { TabletopStackContact } from "./TabletopStackContact";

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
export function contactsTabletopStack<Id extends string, D extends string>(
  builder: AutoMovieArchetypeBuilder<TabletopStackContact | Id, D>,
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
