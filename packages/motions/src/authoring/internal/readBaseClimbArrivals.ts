import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";

function arrivals(plan: IHumanPlan): number[] {
  return plan.contacts
    .filter(({ part, start }): boolean => start > 0 &&
      (part === "leftHand" || part === "rightHand" || part === "leftFoot" || part === "rightFoot"))
    .map(({ start }): number => start * plan.end)
    .sort((a, b): number => a - b);
}

export { arrivals as readBaseClimbArrivals };
