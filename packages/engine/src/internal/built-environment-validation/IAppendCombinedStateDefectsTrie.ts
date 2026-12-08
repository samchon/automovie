import type { IAppendCombinedStateDefectsGroup } from "./IAppendCombinedStateDefectsGroup";

export interface IAppendCombinedStateDefectsTrie {
  children: Map<number, IAppendCombinedStateDefectsTrie>;
  group: IAppendCombinedStateDefectsGroup | undefined;
}
