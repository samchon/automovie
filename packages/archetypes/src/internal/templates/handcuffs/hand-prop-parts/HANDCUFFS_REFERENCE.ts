import type { AutoMovieArchetypeHandcuffs } from "../../../../templates/props/AutoMovieArchetypeHandcuffs";
import { CUFF_DIMENSIONS } from "../wearable-geometry/CUFF_DIMENSIONS";

export const HANDCUFFS_REFERENCE: Readonly<{
  "700C": Readonly<
    Record<AutoMovieArchetypeHandcuffs.HardwareDimension | keyof AutoMovieArchetypeHandcuffs.IReference | "chain", number>
  >;
  "700C-6X": Readonly<Record<AutoMovieArchetypeHandcuffs.HardwareDimension | keyof AutoMovieArchetypeHandcuffs.IReference, number>>;
}> = {
  "700C": {
    ...CUFF_DIMENSIONS,
    strand: 0.0035,
    link: 0.003,
    boxLength: 0.0145,
    boxHeight: 0.012,
    boxWidth: 0.028,
    chain: 0.048,
  },
  "700C-6X": {
    ...CUFF_DIMENSIONS,
    strand: 0.0035,
    link: 0.003,
    boxLength: 0.0145,
    boxHeight: 0.012,
    boxWidth: 0.028,
  },
};
