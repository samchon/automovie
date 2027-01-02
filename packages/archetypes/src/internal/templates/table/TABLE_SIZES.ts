import type { AutoMovieArchetypeTable } from "../../../templates/furniture/AutoMovieArchetypeTable";
import { TABLE_INCH } from "./TABLE_INCH";

export const TABLE_SIZES: Readonly<{
  [K in AutoMovieArchetypeTable.Kind]?: Readonly<
    Record<Exclude<AutoMovieArchetypeTable.IKindSizes[K], "specimen">, Readonly<Partial<Record<AutoMovieArchetypeTable.Dimension, number>>>>
  >;
}> = {
  serviceCounter: {
    length30: { length: 30 * TABLE_INCH },
    length36: { length: 36 * TABLE_INCH },
    length50: { length: 50 * TABLE_INCH },
  },
  pupilDesk: {
    height19: { height: 19 * TABLE_INCH },
    height20: { height: 20 * TABLE_INCH },
    height21: { height: 21 * TABLE_INCH },
    height22: { height: 22 * TABLE_INCH },
    height23: { height: 23 * TABLE_INCH },
    height24: { height: 24 * TABLE_INCH },
    height25: { height: 25 * TABLE_INCH },
    height26: { height: 26 * TABLE_INCH },
    height27: { height: 27 * TABLE_INCH },
    height28: { height: 28 * TABLE_INCH },
    height29: { height: 29 * TABLE_INCH },
    height30: { height: 30 * TABLE_INCH },
    height31: { height: 31 * TABLE_INCH },
  },
};
