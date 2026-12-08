import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { type AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { EQUINE_SADDLE_SEAT_WIDTH } from "./EQUINE_SADDLE_SEAT_WIDTH";
import { EQUINE_SADDLE_TRICK } from "./EQUINE_SADDLE_TRICK";
import type { EquineTackDimensions } from "./EquineTackDimensions";

/**
 * Lay a trick rider's fittings on the riding saddle: a tall horn over the
 * pommel, a handhold on each side of it, a foot strap hanging on each side
 * for the drags and a hippodrome strap across the seat that a standing
 * rider's feet go under. Lay the saddle first.
 *
 * @param builder The equid under construction, its saddle laid.
 * @param d The equid's dimensions.
 * @param rig The equid's rest rig.
 */
export function trickEquineSaddle(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  d: EquineTackDimensions,
  rig: AutoMovieArchetypeEquine.IRig,
): void {
  const top: number = rig.back + 0.04;
  const pommel: number = rig.hitch.z + d.seatSize / 2;
  const hornTop: number = top + 0.03 + EQUINE_SADDLE_TRICK.horn;
  builder.rod(
    "horn",
    0.015,
    AutoMovieEngineVector3.create(0, top + 0.03, pommel),
    AutoMovieEngineVector3.create(0, hornTop, pommel),
    {
      color: "#4a3324",
      share: 0,
    },
  );
  builder.affordance({
    id: "horn",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, hornTop, pommel),
    ),
    extent: null,
    grip: "power",
    aperture: 0.03,
    length: 0.08,
  });
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    builder.affordance({
      id: `${side}Handhold`,
      kind: "handle",
      symmetry: "none",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(
          sign * (EQUINE_SADDLE_SEAT_WIDTH / 2),
          top,
          pommel,
        ),
      ),
      extent: null,
      grip: "power",
      aperture: 0.03,
      length: 0.1,
    });
    const x: number = sign * (rig.barrel.halfWidth + 0.03);
    const strap: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      x,
      top - EQUINE_SADDLE_TRICK.strap,
      pommel,
    );
    builder.rod(
      `strap-${side}`,
      0.008,
      AutoMovieEngineVector3.create(x, top - 0.02, pommel),
      strap,
      {
        color: "#4a3324",
        share: 0,
      },
    );
    builder.affordance({
      id: `${side}Strap`,
      kind: "stirrup",
      frame: AutoMovieArchetypeFrame.upright(strap),
      extent: null,
      width: 0.1,
      length: EQUINE_SADDLE_TRICK.strap,
    });
  }
  const middle: number = rig.hitch.z;
  const over: number = top + EQUINE_SADDLE_TRICK.hippodrome;
  builder.rod(
    "hippodrome",
    0.008,
    AutoMovieEngineVector3.create(-EQUINE_SADDLE_SEAT_WIDTH / 2, over, middle),
    AutoMovieEngineVector3.create(EQUINE_SADDLE_SEAT_WIDTH / 2, over, middle),
    {
      color: "#4a3324",
      share: 0,
    },
  );
  builder.affordance({
    id: "hippodrome",
    kind: "stirrup",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, top, middle),
    ),
    extent: null,
    width: EQUINE_SADDLE_SEAT_WIDTH,
    length: EQUINE_SADDLE_TRICK.hippodrome,
  });
}
