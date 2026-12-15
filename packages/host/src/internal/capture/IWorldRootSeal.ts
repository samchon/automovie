import type { IWorldRootSealWritten } from "./IWorldRootSealWritten";
import type { IWorldRootSection } from "./IWorldRootSection";

/** The record section to write and the step that seals it afterwards. */
export interface IWorldRootSeal {
  section: IWorldRootSection;
  finish(
    recordFile: string,
    recordText: string,
  ): Promise<IWorldRootSealWritten>;
}
