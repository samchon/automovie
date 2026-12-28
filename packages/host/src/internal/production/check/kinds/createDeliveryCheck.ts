import type { IAutoMovieProductionCheckDelivery } from "@automovie/interface";
import * as path from "node:path";

import type { AutoMovieHostProduction } from "../../../../production/AutoMovieHostProduction";
import { createStableFileReader } from "../../../file/createStableFileReader";
import type { IRenderReportReading } from "../../../render/IRenderReportReading";
import { readRenderReport } from "../../../render/readRenderReport";
import { inspectProductionCheckDelivery } from "../inspectProductionCheckDelivery";
import { readProductionCheckRecord } from "../readProductionCheckRecord";

/**
 * Judges the published file by the report that the render left beside it. The
 * checks of one run read an unchanged report and control record once.
 */
export function createDeliveryCheck(): AutoMovieHostProduction.ICheckKind<IAutoMovieProductionCheckDelivery> {
  const readReport: (file: string) => Promise<IRenderReportReading> =
    createStableFileReader((file: string) =>
      readRenderReport(file, path.basename(file)),
    );
  const readRecord: typeof readProductionCheckRecord = createStableFileReader(
    readProductionCheckRecord,
  );
  return {
    kind: "delivery",
    read: (check, context) =>
      inspectProductionCheckDelivery(
        check,
        context.root,
        context.hashFile,
        readReport,
        readRecord,
      ),
  };
}
