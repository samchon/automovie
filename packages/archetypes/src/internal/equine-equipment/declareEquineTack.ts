import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { EQUINE_TACK_COLORS } from "./EQUINE_TACK_COLORS";
import type { IEquineTackForm } from "./IEquineTackForm";
import type { IEquineTackWearer } from "./IEquineTackWearer";
import { declareEquineBareback } from "./declareEquineBareback";
import { declareEquineHarness } from "./declareEquineHarness";
import { declareEquineLead } from "./declareEquineLead";
import { declareEquineMane } from "./declareEquineMane";
import { declareEquinePackSaddle } from "./declareEquinePackSaddle";
import { declareEquineReins } from "./declareEquineReins";
import { declareEquineSaddle } from "./declareEquineSaddle";
import { declareEquineSideSaddle } from "./declareEquineSideSaddle";
import { declareEquineSurcingle } from "./declareEquineSurcingle";
import { fitEquineTack } from "./fitEquineTack";

/**
 * Every piece that a four-legged animal wears. Each adds its measured parts to
 * the declared total.
 *
 * Each band is laid on the animal at rest and keeps that form as it moves.
 */
export function declareEquineTack(
  animal: Omit<IEquineTackWearer, "fit" | "colors">,
  tack: AutoMovieArchetypeEquine.ITack,
): readonly IEquineTackForm[] {
  const { saddle, sideSaddle, bareback, surcingle, reins, lead, mane, harness, pack } = tack;
  const wearer: IEquineTackWearer = {
    ...animal,
    fit: fitEquineTack(tack.fittings),
    colors: { ...EQUINE_TACK_COLORS, ...tack.colors },
  };
  return [
    ...(saddle ? declareEquineSaddle(wearer, saddle) : []),
    ...(sideSaddle ? declareEquineSideSaddle(wearer, sideSaddle) : []),
    ...(bareback ? [declareEquineBareback(wearer, bareback)] : []),
    ...(surcingle ? [declareEquineSurcingle(wearer, surcingle)] : []),
    ...(harness ? [declareEquineHarness(wearer, harness)] : []),
    ...(pack ? [declareEquinePackSaddle(wearer, pack)] : []),
    // A driving bridle has its own bit, which the reins then hold.
    ...(reins ? [declareEquineReins(wearer, reins, harness !== undefined)] : []),
    ...(lead ? [declareEquineLead(wearer, lead)] : []),
    ...(mane ? [declareEquineMane(wearer, mane)] : []),
  ];
}
