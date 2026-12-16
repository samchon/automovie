import type { IGarmentRegionReport } from "./IGarmentRegionReport";
import type { IGarmentShellReport } from "./IGarmentShellReport";

/** Coverage of one measured pose. */
export interface IGarmentCoverageReport {
  /** At least one region exists, every region succeeded and every shell is bound. */
  success: boolean;

  /** One report per shell in input order. */
  shells: IGarmentShellReport[];

  /** One report per requirement in input order. */
  regions: IGarmentRegionReport[];
}
