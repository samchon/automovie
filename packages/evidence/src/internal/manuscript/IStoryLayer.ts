import type { AutoMovieEvidenceProductionStage } from "../../narrative/AutoMovieEvidenceProductionStage";
import type { IAutoMovieEvidenceLayer } from "../../narrative/IAutoMovieEvidenceLayer";
import type { IStoryDuty } from "./IStoryDuty";

/** One authored layer with every default resolved. */
export interface IStoryLayer {
  /** Name in claims, checklists and mirrored evidence folders. */
  name: string;

  /** Folder from the production's folder. */
  root: string;

  /** Patterns of the authored units inside `root`. */
  files: string[];

  /** Patterns of all files whose H2s answer, indexes and strays included. */
  hosts: string[];

  /** Whether the layer's claims are active. */
  stage: AutoMovieEvidenceProductionStage;

  /** Relations to cited layers. */
  cites: IAutoMovieEvidenceLayer.ICitation[];

  /** Checklists the layer answers. */
  duties: IStoryDuty[];

  /** How the layer covers the user's instructions, if it does. */
  instructions?: "every" | "selected";

  /** Outline file inside `root`, if the layer has one. */
  outline?: string;

  /** Stage of the outline's own claims. Defaults to the layer's. */
  outlineStage?: AutoMovieEvidenceProductionStage;

  /** Patterns of subject records that become no entity in code. */
  abstract?: string[];

  /** Whether composition claims realize this layer. */
  realized?: boolean;
}
