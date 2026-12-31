import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { standsOn } from "../../../internal/whole-body/standsOn";

let lead: ReturnType<typeof standsOn> | undefined;

/** The fixed reference of the staged lead. No pose, weight or measured value is retained. */
export function caseStand(): ReturnType<typeof standsOn> {
  lead ??= standsOn({ body: "a", stood: STAGE_START });
  return lead;
}
