import type { IAssertPhysicalReturnPathReturnReceiver } from "./IAssertPhysicalReturnPathReturnReceiver";
import type { IAssertPhysicalReturnPathReturnShape } from "./IAssertPhysicalReturnPathReturnShape";

export interface IAssertPhysicalReturnPathShapePair {
  source: IAssertPhysicalReturnPathReturnShape;
  receivers: readonly IAssertPhysicalReturnPathReturnReceiver[];
}
