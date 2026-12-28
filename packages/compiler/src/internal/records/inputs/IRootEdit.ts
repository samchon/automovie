import type { IRoot } from "./IRoot";

/** One root added, updated, or removed by an incremental `edit` batch. */
export interface IRootEdit {
  readonly key: string;
  readonly before?: IRoot;
  readonly after?: IRoot;
}
