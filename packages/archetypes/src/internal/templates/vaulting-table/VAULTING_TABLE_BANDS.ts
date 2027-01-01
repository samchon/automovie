import type { AutoMovieArchetypeVaultingTable } from "../../../templates/sport/AutoMovieArchetypeVaultingTable";
import type { IAutoMovieModelBand } from "@automovie/interface";
import { VAULTING_TABLE_TOP_BANDS } from "./VAULTING_TABLE_TOP_BANDS";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { VAULTING_TABLE_NORMS_SOURCE } from "./VAULTING_TABLE_NORMS_SOURCE";

export const VAULTING_TABLE_BANDS: Readonly<Record<AutoMovieArchetypeVaultingTable.Kind, Readonly<Partial<Record<AutoMovieArchetypeVaultingTable.Dimension, IAutoMovieModelBand>>>>> = {
  men: {
    ...VAULTING_TABLE_TOP_BANDS,
    height: AutoMovieArchetypeDraw.band("m", 1.34, 1.36, VAULTING_TABLE_NORMS_SOURCE),
  },
  women: {
    ...VAULTING_TABLE_TOP_BANDS,
    height: AutoMovieArchetypeDraw.band("m", 1.24, 1.26, VAULTING_TABLE_NORMS_SOURCE),
  },
};
