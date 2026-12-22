import type { IFatalReport } from "./IFatalReport.ts";
import { mebibytes } from "./mebibytes.ts";

/** Say why a worker died, what its heap held and where the script stood. */
export function describeFatalReport(report: IFatalReport): string[] {
  const { header, javascriptHeap, javascriptStack } = report;
  const spaces: string = Object.entries(javascriptHeap.heapSpaces)
    .filter(([, { used }]) => used > 0)
    .sort(([, a], [, b]) => b.used - a.used)
    .map(([name, { used }]) => `${name} ${mebibytes(used)}`)
    .join(", ");
  return [
    `Worker died: ${header.event}`,
    `  heap ${mebibytes(javascriptHeap.usedMemory)}: ${spaces}`,
    ...(javascriptStack?.stack ?? []).map((line: string): string => `  ${line.trim()}`),
  ];
}
