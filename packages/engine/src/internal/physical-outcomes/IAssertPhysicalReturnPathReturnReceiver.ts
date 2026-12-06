import type { preparePhysicalGeometryContact } from "../physical-geometry/preparePhysicalGeometryContact";
import type { IAssertPhysicalReturnPathReturnShape } from "./IAssertPhysicalReturnPathReturnShape";

export interface IAssertPhysicalReturnPathReturnReceiver {
  receiver: IAssertPhysicalReturnPathReturnShape;
  contact: ReturnType<typeof preparePhysicalGeometryContact>;
}
