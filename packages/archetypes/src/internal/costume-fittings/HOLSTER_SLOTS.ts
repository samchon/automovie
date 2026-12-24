import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { CARTRIDGE_BOX_PLACES } from "../stage-mechanisms/CARTRIDGE_BOX_PLACES";
import { countCartridgePlaces } from "./countCartridgePlaces";

/**
 * The cited slot count of the 1841 Ordnance Manual infantry cartridge box: two
 * upper tin compartments of 6 and 4 loose cartridges each, 20 in total.
 */
export const HOLSTER_SLOTS: Readonly<
  Partial<
    Record<AutoMovieArchetypeHolster.Kind, AutoMovieArchetypeHolster.ISlots>
  >
> = {
  pouch: { capacity: countCartridgePlaces(CARTRIDGE_BOX_PLACES) },
};
