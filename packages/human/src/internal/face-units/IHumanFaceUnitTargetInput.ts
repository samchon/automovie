import type { IHumanFaceUnitsFollowers } from "./IHumanFaceUnitsFollowers";
import type { IHumanFaceUnitsRegion } from "./IHumanFaceUnitsRegion";

/** The binding and material ownership after fitting the lid helpers. */
export interface IHumanFaceUnitTargetInput {
  /** Warped HM08 region and its binding to this skin. */
  region: IHumanFaceUnitsRegion;
  /** Rim followers, absent when the jaw stage solves the lining. */
  followers: IHumanFaceUnitsFollowers | null;
  /** First vertex for each weld. */
  coincident: Int32Array;
  /** Owner index, station and phase per vertex. */
  coordinates: ArrayLike<number>;
  /** Material chart names by owner index. */
  owners: readonly string[];
  /** Share of the donor motion replaced by the bound eyelid surface. */
  influence: ReadonlyMap<number, number> | undefined;
  /** Select a subset of donor channels by name. */
  keep?: (name: string) => boolean;
}
