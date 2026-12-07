import { prepareHumanFootPoint } from "../dance-choreography/prepareHumanFootPoint";

/**
 * A foot's socket point at a placement, the toes' flexion fixed
 * (`prepareHumanFootPoint`).
 */
export type StepOverPathSwingFootPoint = ReturnType<ReturnType<typeof prepareHumanFootPoint>>;
