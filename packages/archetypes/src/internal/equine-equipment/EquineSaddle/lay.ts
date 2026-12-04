import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { type AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";
import { type IBarrel, solids } from "../../quadruped-equipment/QuadrupedAttachments";
import { EquineSaddleTree, type IBar } from "../EquineSaddleTree";
import { EquineStirrup } from "../EquineStirrup";
import type { Dimensions } from "../EquineTack";

import { SEAT_WIDTH } from "./SEAT_WIDTH";
import { WEIGHT } from "./WEIGHT";
import { rein } from "./rein";

/**
 * Lay the riding saddle, its stirrups and its reins on an equid under
 * construction.
 * Parameter builder: The equid under construction, its body laid.
 * Parameter d: The equid's dimensions.
 * Parameter rig: The equid's rest rig.
 * Parameter trick: Whether the pommel carries the trick saddle's outer grips.
 */
export function lay(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  d: Dimensions,
  rig: AutoMovieArchetypeEquine.IRig,
  trick: boolean,
): void {
  const back: number = rig.back;
  // The saddle on the back behind the withers, and what the rider holds and stands in.
  const top: number = back + 0.04;
  const centre: number = rig.hitch.z;
  const bar: number = centre + 0.05;
  const barrel: IBarrel =
    solids(rig).trunk;
  const edge: IBar = EquineSaddleTree(builder, {
    centre,
    top,
    length: d.seatSize,
    bar,
    trickGripHalf: trick ? SEAT_WIDTH / 2 : undefined,
    // The rider's feet rest in the two stirrups laid below.
    footrests: { left: "leftStirrup", right: "rightStirrup" },
    barrel,
    share: (100 * WEIGHT) / d.mass,
  });
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    EquineStirrup(builder, {
      side,
      tread: AutoMovieEngineVector3.create(
        sign * (barrel.section.halfWidth + 0.03),
        top - d.stirrupDrop,
        bar,
      ),
      width: d.stirrupWidth,
      drop: d.stirrupDrop,
      saddle: edge,
      barrel,
      color: "#4a3324",
    });
    rein(builder, d, rig, side);
  }
}
