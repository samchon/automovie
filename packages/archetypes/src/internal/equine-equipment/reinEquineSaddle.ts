import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import type { EquineTackDimensions } from "./EquineTackDimensions";

import { EQUINE_SADDLE_HELD } from "./EQUINE_SADDLE_HELD";

/**
 * Lay one rein from the corner of the mouth back to where the hand holds it
 * above the withers, with its `leftRein` or `rightRein` contact. Every
 * bridled tack lays the same reins.
 * Parameter builder: The equid under construction, its body laid.
 * Parameter d: The equid's dimensions.
 * Parameter rig: The equid's rest rig.
 * Parameter side: The rein's side: `left` on `+X`, `right` on `-X`.
 */
export function reinEquineSaddle(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  d: EquineTackDimensions,
  rig: AutoMovieArchetypeEquine.IRig,
  side: "left" | "right",
): void {
  const sign: number = side === "left" ? 1 : -1;
  const hand: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    sign * 0.08,
    rig.back + 0.15,
    rig.trunk / 2 - 0.1,
  );
  const bit: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    sign * 0.05 * d.withersHeight,
    rig.mouth.y,
    rig.mouth.z,
  );
  builder.affordance({
    id: `${side}Rein`,
    kind: "rein",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      hand,
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.subtract(bit, hand),
    ),
    extent: null,
    grip: "power",
    aperture: d.reinWidth,
    length: EQUINE_SADDLE_HELD.rein,
  });

  // The occupied held run stays on the line even as the bit moves.
  builder.span(
    `rein-${side}`,
    {
      type: "affordance",
      affordance: `${side}Rein`,
      overhang: EQUINE_SADDLE_HELD.rein / 2,
    },
    builder.anchor("head", bit),
    d.reinWidth / 2,
    { color: "#4a3324", share: 0 },
  );
}
