import type { IAssemblyContactMeasurement } from "./IAssemblyContactMeasurement";
import type { IAssemblyContactSkipped } from "./IAssemblyContactSkipped";
import type { IAssemblyContactUnsupported } from "./IAssemblyContactUnsupported";

/** Ordered evidence in model space. A missing calculation never proves clearance. */
export type IAssemblyContactResult =
  | IAssemblyContactMeasurement
  | IAssemblyContactSkipped
  | IAssemblyContactUnsupported;
