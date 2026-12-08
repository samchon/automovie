import type { IAutoMoviePoses } from "@automovie/interface";

import type { PlanPhysicalCoupledTargetsRefusal } from "./PlanPhysicalCoupledTargetsRefusal";
import type { PlanPhysicalCoupledTargetsReport } from "./PlanPhysicalCoupledTargetsReport";

export type IPlanPhysicalCoupledTargetsResult =
  | (PlanPhysicalCoupledTargetsReport & {
      readonly kind: "converged";
      readonly targets: Readonly<Record<string, IAutoMoviePoses>>;
    })
  | (PlanPhysicalCoupledTargetsReport & {
      readonly kind: "unconverged";
      readonly reason: "iteration-budget" | "stalled";
    })
  | PlanPhysicalCoupledTargetsRefusal;
