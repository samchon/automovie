import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { type AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { EquineMane } from "../equine-body-placement/EquineMane";
import { EQUINE_SADDLE_WEIGHT } from "./EQUINE_SADDLE_WEIGHT";
import { EQUINE_SIDE_SADDLE_WEIGHT } from "./EQUINE_SIDE_SADDLE_WEIGHT";
import type { EquineTackDimensions } from "./EquineTackDimensions";
import type { EquineTackSelection } from "./EquineTackSelection";
import { barebackEquineSaddle } from "./barebackEquineSaddle";
import { layEquineHarness } from "./layEquineHarness";
import { layEquinePack } from "./layEquinePack";
import { layEquineSaddle } from "./layEquineSaddle";
import { layEquineSideSaddle } from "./layEquineSideSaddle";
import { layEquineSurcingle } from "./layEquineSurcingle";
import { leadEquineSaddle } from "./leadEquineSaddle";
import { pillionEquineSaddle } from "./pillionEquineSaddle";
import { saddleEquinePack } from "./saddleEquinePack";
import { trickEquineSaddle } from "./trickEquineSaddle";

/**
 * Lay an equid's tack on its laid body and give the tack's own read mass, which
 * the equid producer adds on top of the equid's drawn mass.
 *
 * `saddle` lays the riding saddle and the lead (`layEquineSaddle`), `both` adds
 * the harness under it, `harness` the driving harness alone
 * (`layEquineHarness`), `pack` the pack saddle and the lead (`layEquinePack`),
 * `bareback` the bridle's reins and the back seat with the lead, `sidesaddle`
 * the side saddle (`layEquineSideSaddle`) with the lead, `surcingle` the
 * vaulting surcingle and pad (`layEquineSurcingle`), `double` the riding saddle
 * with a pillion pad behind it (`pillionEquineSaddle`), `trick` the riding
 * saddle with a trick rider's horn, handholds and straps (`trickEquineSaddle`),
 * and `bare` nothing.
 * Parameter selection: The selected tack, with clearance when it needs a croup
 * piece.
 * Parameter builder: The equid under construction, its body laid.
 * Parameter d: The equid's dimensions.
 * Parameter rig: The equid's rest rig.
 * Returns: The tack's mass, kilograms: a saddle's read weight, the rigged pack
 * saddle's, or 0 for tack whose weight no maker states.
 */
export function EquineTack(
  selection: EquineTackSelection,
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  d: EquineTackDimensions,
  rig: AutoMovieArchetypeEquine.IRig,
): number {
  if (selection.kind === "pack") {
    layEquinePack(
      builder,
      { ...d, croupClearance: selection.croupClearance },
      rig,
    );
    leadEquineSaddle(builder, rig.nose, d.withersHeight);
    return saddleEquinePack(d.withersHeight).rigged;
  }

  const tack: Exclude<AutoMovieArchetypeEquine.Tack, "pack"> = selection.kind;
  const h: number = d.withersHeight;
  if (
    tack === "saddle" ||
    tack === "both" ||
    tack === "double" ||
    tack === "trick"
  ) {
    layEquineSaddle(builder, d, rig, tack === "trick");
    if (tack === "double") pillionEquineSaddle(builder, d, rig);
    if (tack === "trick") trickEquineSaddle(builder, d, rig);
    leadEquineSaddle(builder, rig.nose, h);
    EquineMane(builder, rig);

    // A postilion's horse wears its harness under the riding saddle; the saddle's read weight is its own, the rest of its tack massless, unread.
    if (tack === "both") layEquineHarness(builder, d, rig);
    return EQUINE_SADDLE_WEIGHT;
  }
  if (tack === "harness") {
    layEquineHarness(builder, d, rig);
    return 0;
  }
  if (tack === "bareback") {
    barebackEquineSaddle(builder, d, rig);
    leadEquineSaddle(builder, rig.nose, h);
    return 0;
  }
  if (tack === "sidesaddle") {
    layEquineSideSaddle(builder, d, rig);
    leadEquineSaddle(builder, rig.nose, h);
    return EQUINE_SIDE_SADDLE_WEIGHT;
  }
  if (tack === "surcingle") layEquineSurcingle(builder, rig);
  return 0;
}
