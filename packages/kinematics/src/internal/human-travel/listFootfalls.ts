import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IGaitContact } from "../human-gait/IGaitContact";
import type { IGaitPlan } from "../human-gait/IGaitPlan";
import type { ITravelPlan } from "./ITravelPlan";

/** Every step of one plan. */
export function listFootfalls({ start, plan }: { start: number; plan: IGaitPlan }): ITravelPlan["footfalls"][number][] {
  const lifted: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  return plan.contacts.flatMap(({ effector, place, start: time, end }: IGaitContact): ITravelPlan["footfalls"][number][] => {
    const side: AutoMovieHumanSide = effector === "leftFoot" ? "left" : "right";
    const leave: number = lifted[side];
    lifted[side] = end;
    return time > 0 && place ? [{ leave: start + leave, time: start + time, side, point: place.position }] : [];
  });
}
