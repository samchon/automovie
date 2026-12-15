import type { AutoMovieArchetypeEquineEncounterCue } from "../../animals/equine/AutoMovieArchetypeEquineEncounterCue";
import type { IEquineEncounterRegion } from "./IEquineEncounterRegion";

/**
 * Each region's bar and the share along it, from the bar's start, of its aimed
 * point.
 */
export const EQUINE_ENCOUNTER_REGIONS: Readonly<
  Record<AutoMovieArchetypeEquineEncounterCue.Region, IEquineEncounterRegion>
> = {
  neck: { bar: "neck", along: 0.5 },
  head: { bar: "head", along: 0.4 },
  shoulder: { bar: "trunk", along: 0.85 },
  barrel: { bar: "trunk", along: 0.5 },
  hindquarters: { bar: "hindquarters", along: 0.5 },
};
