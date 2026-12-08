import { AutoMovieEngineVector3 } from "@automovie/engine";

import { type AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { EQUINE_SADDLE_PILLION } from "./EQUINE_SADDLE_PILLION";
import { EQUINE_SADDLE_SADDLE_GAP } from "./EQUINE_SADDLE_SADDLE_GAP";
import { EQUINE_SADDLE_SEAT_WIDTH } from "./EQUINE_SADDLE_SEAT_WIDTH";
import type { EquineTackDimensions } from "./EquineTackDimensions";

/**
 * Lay a pillion pad on the loins behind the riding saddle's cantle, with the
 * passenger's `pillion` seat astride on it, entered from the near side. Lay
 * the saddle first.
 *
 * @param builder The equid under construction, its saddle laid.
 * @param d The equid's dimensions.
 * @param rig The equid's rest rig.
 */
export function pillionEquineSaddle(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  d: EquineTackDimensions,
  rig: AutoMovieArchetypeEquine.IRig,
): void {
  const front: number = rig.hitch.z - d.seatSize / 2 - EQUINE_SADDLE_SADDLE_GAP;
  const top: number = rig.back + EQUINE_SADDLE_PILLION.thick;
  builder.box(
    "pillionPad",
    AutoMovieEngineVector3.create(
      EQUINE_SADDLE_SEAT_WIDTH,
      EQUINE_SADDLE_PILLION.thick,
      EQUINE_SADDLE_PILLION.depth,
    ),
    AutoMovieEngineVector3.create(
      0,
      top - EQUINE_SADDLE_PILLION.thick / 2,
      front - EQUINE_SADDLE_PILLION.depth / 2,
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
    depth: EQUINE_SADDLE_PILLION.depth,
    width: EQUINE_SADDLE_SEAT_WIDTH,
    astride: true,
    mount: "left",
  });
}
