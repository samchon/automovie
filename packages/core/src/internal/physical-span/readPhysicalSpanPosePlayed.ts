import type { IAutoMovieCorePhysicalBinding } from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";

export function readPhysicalSpanPosePlayed(
  bound: Pick<IAutoMovieCorePhysicalBinding, "spans">,
  at: number,
  t: number,
): AutoMovieCorePhysicalBalanceTypes.IPrepareDisturbanceSpanSample | undefined {
  const played = bound.spans[at]?.played;
  return played?.time === t ? played.sample : undefined;
}
