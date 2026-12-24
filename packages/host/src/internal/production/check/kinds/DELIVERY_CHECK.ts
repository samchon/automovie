import type { IAutoMovieProductionCheckDelivery } from "@automovie/interface";

import type { AutoMovieHostProduction } from "../../../../production/AutoMovieHostProduction";
import { inspectProductionCheckDelivery } from "../inspectProductionCheckDelivery";

/** Judges the published file by the report that the render left beside it. */
export const DELIVERY_CHECK: AutoMovieHostProduction.ICheckKind<IAutoMovieProductionCheckDelivery> =
  {
    kind: "delivery",
    read: (check, context) =>
      inspectProductionCheckDelivery(check, context.root, context.hashFile),
  };
