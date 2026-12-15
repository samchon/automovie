import { AutoMovieCoreVector3 } from "@automovie/core";

import { type AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { EQUINE_SADDLE_BAREBACK } from "./EQUINE_SADDLE_BAREBACK";
import { EQUINE_SADDLE_SEAT_WIDTH } from "./EQUINE_SADDLE_SEAT_WIDTH";
import type { EquineTackDimensions } from "./EquineTackDimensions";
import { reinEquineSaddle } from "./reinEquineSaddle";

/**
 * Lay a bareback bridle: the two reins and a `seat` contact on the horse's
 * own back where a saddle would sit, with no saddle, stirrup or handle. The
 * seat is sat astride and mounted from the near side; its height is the back
 * itself, so the rider sits a saddle's thickness lower than in the riding
 * saddle.
 *
 * @param builder The equid under construction, its body laid.
 * @param d The equid's dimensions.
 * @param rig The equid's rest rig.
 */
export function barebackEquineSaddle(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  d: EquineTackDimensions,
  rig: AutoMovieArchetypeEquine.IRig,
): void {
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(
        0,
        rig.back,
        rig.hitch.z + EQUINE_SADDLE_BAREBACK / 2,
      ),
    ),
    extent: null,
    depth: EQUINE_SADDLE_BAREBACK,
    width: EQUINE_SADDLE_SEAT_WIDTH,
    astride: true,
    mount: "left",
  });
  reinEquineSaddle(builder, d, rig, "left");
  reinEquineSaddle(builder, d, rig, "right");
}
