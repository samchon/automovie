import { AutoMovieCoreVector3 } from "@automovie/core";

import { type AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { HORSE_BANDS } from "../equine-animation-data/HORSE_BANDS";
import type { IQuadrupedAttachmentsBarrel } from "../quadruped-equipment/IQuadrupedAttachmentsBarrel";
import { solidsQuadrupedAttachments } from "../quadruped-equipment/solidsQuadrupedAttachments";
import { EQUINE_SADDLE_SEAT_WIDTH } from "./EQUINE_SADDLE_SEAT_WIDTH";
import { EQUINE_SADDLE_WEIGHT } from "./EQUINE_SADDLE_WEIGHT";
import type { EquineTackDimensions } from "./EquineTackDimensions";
import type { IEquineSaddleTreeBar } from "./IEquineSaddleTreeBar";
import { layEquineSaddleTree } from "./layEquineSaddleTree";
import { layEquineStirrup } from "./layEquineStirrup";
import { reinEquineSaddle } from "./reinEquineSaddle";

/**
 * Lay the riding saddle, its stirrups and its reins on an equid under
 * construction.
 * @param builder The equid under construction, its body laid.
 * @param d The equid's dimensions.
 * @param rig The equid's rest rig.
 * @param trick Whether the pommel carries the trick saddle's outer grips.
 */
export function layEquineSaddle(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  d: EquineTackDimensions,
  rig: AutoMovieArchetypeEquine.IRig,
  trick: boolean,
): void {
  const back: number = rig.back;
  // The saddle on the back behind the withers, and what the rider holds and stands in.
  const top: number = back + 0.04;
  const centre: number = rig.hitch.z;
  const bar: number = centre + 0.05;
  const barrel: IQuadrupedAttachmentsBarrel =
    solidsQuadrupedAttachments(rig).trunk;
  const edge: IEquineSaddleTreeBar = layEquineSaddleTree(builder, {
    centre,
    top,
    length: d.seatSize,
    bar,
    trickGripHalf: trick ? EQUINE_SADDLE_SEAT_WIDTH / 2 : undefined,
    // The rider's feet rest in the two stirrups laid below.
    footrests: { left: "leftStirrup", right: "rightStirrup" },
    barrel,
    share: (100 * EQUINE_SADDLE_WEIGHT) / d.mass,
  });
  for (const [side, sign] of [
    ["left", 1],
    ["right", -1],
  ] as const) {
    layEquineStirrup(builder, {
      side,
      tread: AutoMovieCoreVector3.create(
        sign * (barrel.section.halfWidth + 0.03),
        top - d.stirrupDrop,
        bar,
      ),
      width: d.stirrupWidth,
      drop: d.stirrupDrop,
      leathers: [
        HORSE_BANDS.stirrupDrop.minimum,
        HORSE_BANDS.stirrupDrop.maximum,
      ],
      saddle: edge,
      barrel,
      color: "#4a3324",
    });
    reinEquineSaddle(builder, d, rig, side);
  }
}
