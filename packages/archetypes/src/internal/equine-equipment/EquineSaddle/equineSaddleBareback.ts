import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";
import type { Dimensions } from "../EquineTack";

import { BAREBACK } from "./BAREBACK";
import { SEAT_WIDTH } from "./SEAT_WIDTH";
import { rein } from "./rein";

/*
 * Lay a bareback bridle: the two reins and a `seat` contact on the horse's
 * own back where a saddle would sit, with no saddle, stirrup or handle. The
 * seat is sat astride and mounted from the near side; its height is the back
 * itself, so the rider sits a saddle's thickness lower than in the riding
 * saddle.
 * Parameter builder: The equid under construction, its body laid.
 * Parameter d: The equid's dimensions.
 * Parameter rig: The equid's rest rig.
 */
function bareback(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  d: Dimensions,
  rig: AutoMovieArchetypeEquine.IRig,
): void {
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, rig.back, rig.hitch.z + BAREBACK / 2),
    ),
    extent: null,
    depth: BAREBACK,
    width: SEAT_WIDTH,
    astride: true,
    mount: "left",
  });
  rein(builder, d, rig, "left");
  rein(builder, d, rig, "right");
}

export { bareback as equineSaddleBareback };
