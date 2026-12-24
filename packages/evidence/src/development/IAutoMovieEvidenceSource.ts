import type { EvidenceProgrammingSymbol } from "@wrtnlabs/evidence";

import type { IAutoMovieEvidenceCitation } from "../narrative/IAutoMovieEvidenceCitation";

/** Describes one kind of source file and what its declarations must cite. */
export interface IAutoMovieEvidenceSource {
  /** Names the kind in reports. */
  name: string;

  /**
   * TypeScript files from the production's folder, applied in order. A leading
   * `!` leaves files out.
   */
  files: string[];

  /**
   * Kinds of exported declaration that answer. Defaults to types and
   * functions.
   */
  symbol?: EvidenceProgrammingSymbol | EvidenceProgrammingSymbol[];

  /**
   * Checklist files every declaration answers, from the reference folder
   * `skills` selects, such as `contracts/development/vehicles.md`.
   */
  checklists?: string[];

  /** Story layers these declarations must cite between them. */
  cites?: IAutoMovieEvidenceCitation[];
}
