import type { IHumanMaterialContactSnapshot } from "./IHumanMaterialContactSnapshot";
import type { IHumanPreparedMaterialContactSite } from "./IHumanPreparedMaterialContactSite";

export type MaterialSite = (
  opening: number,
  sampled?: IHumanMaterialContactSnapshot,
) => IHumanPreparedMaterialContactSite;
