import type { IFatalReport } from "./IFatalReport";
import { mebibytes } from "./mebibytes.ts";

/** Say why a worker died, what its heap held and where the script stood. */
export function describeFatalReport(report: IFatalReport): string[] {
  const { header, javascriptHeap, javascriptStack }: IFatalReport = report;
  const spaces: string = Object.entries(javascriptHeap.heapSpaces)
    .map(([name, { used }]: [string, { used: number }]): [string, number] => [name, used])
    .filter(([, used]: [string, number]): boolean => used > 0)
    .sort(([, a]: [string, number], [, b]: [string, number]): number => b - a)
    .map(([name, used]: [string, number]): string => `${name} ${mebibytes(used)}`)
    .join(", ");
  return [
    `Worker died: ${header.event}`,
    `  heap ${mebibytes(javascriptHeap.usedMemory)}: ${spaces}`,
    ...(javascriptStack?.stack ?? []).map((line: string): string => `  ${line.trim()}`),
  ];
}
