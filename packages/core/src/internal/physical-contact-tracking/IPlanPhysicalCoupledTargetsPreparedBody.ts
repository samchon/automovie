import type { prepareInitialPhysicalContactTargets } from "../physical-contact-targets/prepareInitialPhysicalContactTargets";
import type { preparePhysicalContactBindingAdmission } from "../physical-contact-targets/preparePhysicalContactBindingAdmission";
import type { preparePhysicalContactTargetBones } from "../physical-contact-targets/preparePhysicalContactTargetBones";
import type { preparePhysicalContactTargetRows } from "../physical-contact-targets/preparePhysicalContactTargetRows";
import type { PlanPhysicalCoupledTargetsBody } from "./PlanPhysicalCoupledTargetsBody";

export interface IPlanPhysicalCoupledTargetsPreparedBody {
  body: PlanPhysicalCoupledTargetsBody;
  admit: ReturnType<
    ReturnType<typeof preparePhysicalContactBindingAdmission>["forBody"]
  >;
  seed: ReturnType<typeof prepareInitialPhysicalContactTargets>;
  bonesOf: ReturnType<typeof preparePhysicalContactTargetBones>;
  rowsOf: ReturnType<typeof preparePhysicalContactTargetRows>;
}
