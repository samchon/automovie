import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";
import type { Dimensions } from "../EquineTack";

import { SADDLE_GAP } from "./SADDLE_GAP";
import { PILLION } from "./PILLION";
import { SEAT_WIDTH } from "./SEAT_WIDTH";

/*
 * Lay a pillion pad on the loins behind the riding saddle's cantle, with the
 * passenger's `pillion` seat astride on it, entered from the near side. Lay
 * the saddle first.
 * Parameter builder: The equid under construction, its saddle laid.
 * Parameter d: The equid's dimensions.
 * Parameter rig: The equid's rest rig.
 */
function pillion(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  d: Dimensions,
  rig: AutoMovieArchetypeEquine.IRig,
): void {
  const front: number = rig.hitch.z - d.seatSize / 2 - SADDLE_GAP;
  const top: number = rig.back + PILLION.thick;
  builder.box(
    "pillionPad",
    AutoMovieEngineVector3.create(SEAT_WIDTH, PILLION.thick, PILLION.depth),
    AutoMovieEngineVector3.create(
      0,
      top - PILLION.thick / 2,
      front - PILLION.depth / 2,
    ),
    { color: "#5b4030", share: 0 },
  );
  builder.affordance({
    id: "pillion",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, top, front),
    ),
    extent: null,
    depth: PILLION.depth,
    width: SEAT_WIDTH,
    astride: true,
    mount: "left",
  });
}

export { pillion as equineSaddlePillion };
