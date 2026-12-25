import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { ITackForm } from "./ITackForm";
import type { ITackWearer } from "./ITackWearer";
import { TACK_COLORS } from "./TACK_COLORS";
import { declareBareback } from "./declareBareback";
import { declareHarness } from "./declareHarness";
import { declareLead } from "./declareLead";
import { declarePackSaddle } from "./declarePackSaddle";
import { declareReins } from "./declareReins";
import { declareSaddle } from "./declareSaddle";
import { declareSideSaddle } from "./declareSideSaddle";
import { declareSurcingle } from "./declareSurcingle";
import { declareTackMane } from "./declareTackMane";
import { fitTack } from "./fitTack";

/**
 * Every piece that a four-legged animal wears. Each adds its measured parts to
 * the declared total.
 *
 * Each band is laid on the animal at rest and keeps that form as it moves.
 */
export function declareTack(
  animal: Omit<ITackWearer, "fit" | "colors">,
  tack: AutoMovieArchetypeEquid.ITack,
): readonly ITackForm[] {
  const { saddle, sideSaddle, bareback, surcingle, reins, lead, mane, harness, pack } = tack;
  const wearer: ITackWearer = {
    ...animal,
    fit: fitTack(tack.fittings),
    colors: { ...TACK_COLORS, ...tack.colors },
  };
  return [
    ...(saddle ? declareSaddle(wearer, saddle) : []),
    ...(sideSaddle ? declareSideSaddle(wearer, sideSaddle) : []),
    ...(bareback ? [declareBareback(wearer, bareback)] : []),
    ...(surcingle ? [declareSurcingle(wearer, surcingle)] : []),
    ...(harness ? [declareHarness(wearer, harness)] : []),
    ...(pack ? [declarePackSaddle(wearer, pack)] : []),
    // A driving bridle has its own bit, which the reins then hold.
    ...(reins ? [declareReins(wearer, reins, harness !== undefined)] : []),
    ...(lead ? [declareLead(wearer, lead)] : []),
    ...(mane ? [declareTackMane(wearer, mane)] : []),
  ];
}
