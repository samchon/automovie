import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { IAutoMovieEnginePhysicalBinding } from "../../physics/IAutoMovieEnginePhysicalBinding";

export function readPhysicalSpanPosePlayed(
  bound: Pick<IAutoMovieEnginePhysicalBinding, "spans">,
  at: number,
  t: number,
): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample | undefined {
  const played = bound.spans[at]?.played;
  return played?.time === t ? played.sample : undefined;
}
