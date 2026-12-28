import type { IArchetypeCaptureFault } from "./IArchetypeCaptureFault";

/** One line for a noted fault. */
export function tellFault({ label, finding }: IArchetypeCaptureFault): string {
  return `${label}: ${finding.path}: ${finding.reason}`;
}
