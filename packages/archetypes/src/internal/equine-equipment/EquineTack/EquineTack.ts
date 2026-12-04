import type { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { type AutoMovieArchetypeEquine } from "../../../animals/AutoMovieArchetypeEquine";
import { lay } from "../EquineHarness";
import { EquineMane } from "../../equine-body-placement/EquineMane";
import { lay as equinePackLay, saddle } from "../EquinePack";
import * as EquineSaddle from "../EquineSaddle";
import { lay as equineSideSaddleLay, WEIGHT } from "../EquineSideSaddle";
import { lay as equineSurcingleLay } from "../EquineSurcingle";

import type { Selection } from "./Selection";
import type { Dimensions } from "./Dimensions";

/**
 * Lay an equid's tack on its laid body and give the tack's own read mass, which
 * the equid producer adds on top of the equid's drawn mass.
 *
 * `saddle` lays the riding saddle and the lead (`EquineSaddle`), `both` adds
 * the harness under it, `harness` the driving harness alone (`EquineHarness`),
 * `pack` the pack saddle and the lead (`EquinePack`), `bareback` the bridle's
 * reins and the back seat with the lead, `sidesaddle` the side saddle
 * (`EquineSideSaddle`) with the lead, `surcingle` the vaulting surcingle and
 * pad (`EquineSurcingle`), `double` the riding saddle with a pillion pad behind
 * it (`EquineSaddle.pillion`), `trick` the riding saddle with a trick rider's
 * horn, handholds and straps (`EquineSaddle.trick`), and `bare` nothing.
 * Parameter selection: The selected tack, with clearance when it needs a croup
 * piece.
 * Parameter builder: The equid under construction, its body laid.
 * Parameter d: The equid's dimensions.
 * Parameter rig: The equid's rest rig.
 * Returns: The tack's mass, kilograms: a saddle's read weight, the rigged pack
 * saddle's, or 0 for tack whose weight no maker states.
 */
export function EquineTack(
  selection: Selection,
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  d: Dimensions,
  rig: AutoMovieArchetypeEquine.IRig,
): number {
  if (selection.kind === "pack") {
    equinePackLay(
      builder,
      { ...d, croupClearance: selection.croupClearance },
      rig,
    );
    EquineSaddle.lead(builder, rig.nose, d.withersHeight);
    return saddle(d.withersHeight).rigged;
  }

  const tack: Exclude<AutoMovieArchetypeEquine.Tack, "pack"> = selection.kind;
  const h: number = d.withersHeight;
  if (
    tack === "saddle" ||
    tack === "both" ||
    tack === "double" ||
    tack === "trick"
  ) {
    EquineSaddle.lay(builder, d, rig, tack === "trick");
    if (tack === "double") EquineSaddle.pillion(builder, d, rig);
    if (tack === "trick") EquineSaddle.trick(builder, d, rig);
    EquineSaddle.lead(builder, rig.nose, h);
    EquineMane(builder, rig);

    // A postilion's horse wears its harness under the riding saddle; the saddle's read weight is its own, the rest of its tack massless, unread.
    if (tack === "both") lay(builder, d, rig);
    return EquineSaddle.WEIGHT;
  }
  if (tack === "harness") {
    lay(builder, d, rig);
    return 0;
  }
  if (tack === "bareback") {
    EquineSaddle.bareback(builder, d, rig);
    EquineSaddle.lead(builder, rig.nose, h);
    return 0;
  }
  if (tack === "sidesaddle") {
    equineSideSaddleLay(builder, d, rig);
    EquineSaddle.lead(builder, rig.nose, h);
    return WEIGHT;
  }
  if (tack === "surcingle") equineSurcingleLay(builder, rig);
  return 0;
}
