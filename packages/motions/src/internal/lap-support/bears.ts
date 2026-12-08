import type { IHumanMaterialContactPair } from "../material-contact/geometry/IHumanMaterialContactPair";
import { SIT_ON_LAP_BEARING } from "./SIT_ON_LAP_BEARING";

/**
 * Whether both thighs bear the pelvis.
 */
export function bears(pairs: readonly IHumanMaterialContactPair[]): boolean {
  return (
    pairs.length === 2 &&
    pairs.every(
      (site: IHumanMaterialContactPair): boolean =>
        Math.abs(site.first.clearance) <= SIT_ON_LAP_BEARING,
    )
  );
}
