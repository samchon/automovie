import { AutoMovieArchetypeEnvironmentFurnishing } from "../../../environments/AutoMovieArchetypeEnvironmentFurnishing";
import { FURNITURE_INPUTS } from "./FURNITURE_INPUTS";
import { GYM_INPUTS } from "./GYM_INPUTS";

/** What an author states for each furnished room beside its layout, metres and kilograms. */
export const ROOM_INPUTS = {
  living: {
    sofa: FURNITURE_INPUTS.seat.sofa,
    coffee: { height: 0.43, mass: 12 },
    armchair: FURNITURE_INPUTS.seat.armchair,
    bookcase: FURNITURE_INPUTS.storage.bookcase,
    tableGap: 0.45,
  },
  kitchen: {
    counter: { length: 1.8, mass: 65 },
    counterHeight: 0.914,
    workAisle:
      AutoMovieArchetypeEnvironmentFurnishing.CLEARANCES.workAisle.depth,
  },
  bedroom: {
    bed: { kind: "double", ...FURNITURE_INPUTS.bed.double },
    wardrobe: FURNITURE_INPUTS.storage.wardrobe,
    chest: FURNITURE_INPUTS.storage.chest,
    chestGap: 0.1,
  },
  office: {
    desk: { length: 1.4, mass: 28 },
    chair: FURNITURE_INPUTS.seat.office,
    filing: FURNITURE_INPUTS.storage.filingCabinet,
    bookcase: FURNITURE_INPUTS.storage.bookcase,
  },
  cafe: {
    counter: { mass: 62 },
    table: { mass: 34 },
    chair: FURNITURE_INPUTS.seat.dining,
  },
  gym: { bench: GYM_INPUTS.bench, dumbbell: GYM_INPUTS.dumbbell },
} as const;
