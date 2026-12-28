import type { IArchetypeCaptureFault } from "./IArchetypeCaptureFault";
import { tellFault } from "./tellFault";

/** Tell a fault on the console by its own severity. */
export function reportFault(fault: IArchetypeCaptureFault): void {
  if (fault.finding.severity === "error") console.error(tellFault(fault));
  else console.warn(tellFault(fault));
}
