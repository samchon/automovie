import type { IEnvironmentDraft } from "./IEnvironmentDraft";
import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import type { IEnvironmentModelUse } from "./IEnvironmentModelUse";

/** A content once drafted, with the findings on it. */
export interface IEnvironmentDrafted {
  /** The draft, or `null` when the findings leave none. */
  readonly draft: IEnvironmentDraft | null;

  /** The findings, which every entry with this content repeats under its name. */
  readonly findings: readonly IEnvironmentFinding[];

  /** The model sources it read, for contents that state the same one. */
  readonly models: readonly IEnvironmentModelUse[];
}
