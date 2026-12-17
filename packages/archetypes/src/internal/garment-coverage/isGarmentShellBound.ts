import type { IGarmentShellReport } from "./IGarmentShellReport";

/** Whether a measured shell is usable and free of anchor and placement findings. */
export function isGarmentShellBound(report: IGarmentShellReport): boolean {
  return !report.malformed &&
    report.unbound.length === 0 &&
    report.detached.length === 0 &&
    report.sunken.length === 0 &&
    report.straddling.length === 0 &&
    report.reversed.length === 0;
}
