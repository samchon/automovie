
import { prepareAngle } from "../keyframes/motionEnvelopes";

export function stepPlannerAngle(value: number): number {
  return prepareAngle(0, value)(1);
}
