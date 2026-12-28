import type {
  EvidenceProgrammingSymbol,
  IEvidenceMarkdownReference,
} from "@wrtnlabs/evidence";

/** One kind of source file with everything its declarations answer. */
export interface IDevelopmentSource {
  /** Name in reports. */
  name: string;

  /** Files from the production's folder. */
  files: string[];

  /** Kinds of exported declaration that answer. */
  symbol: EvidenceProgrammingSymbol[];

  /** Checklist files from the reference folder. */
  checklists: string[];

  /** Story text the declarations must cite. */
  cites: IEvidenceMarkdownReference[];

  /** Whether nothing it answers exists yet. */
  disabled?: boolean;

  /** Whether this source cites screenplay sections, which fixed text omits. */
  sectionCites?: boolean;
}
