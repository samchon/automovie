import type { IWorldRootSection } from "./IWorldRootSection";
import type { IWorldRootSealWritten } from "./IWorldRootSealWritten";

/* The record section to write and the step that seals it afterwards. */
export interface IWorldRootSeal {
  section: IWorldRootSection;
  finish(
    recordFile: string,
    recordText: string,
  ): Promise<IWorldRootSealWritten>;
}
