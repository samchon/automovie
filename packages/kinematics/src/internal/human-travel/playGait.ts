import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitPlan } from "../human-gait/IGaitPlan";
import type { IGaitRoot } from "../human-gait/IGaitRoot";
import { placeLevel } from "../human-gait/placeLevel";
import type { ITravelCarriage } from "./ITravelCarriage";
import type { ITravelPlan } from "./ITravelPlan";
import { listFootfalls } from "./listFootfalls";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const ENTERED: ITravelCarriage = {
  shoulder: 0, flexion: 0, abduction: 0, elbow: 0, bend: 0, lean: 0, rise: 0, bob: 0, heels: 0,
};

/**
 * Take one plan of steps as a route of its own, with the trunk and the arms as entered.
 *
 * @param props.on The prop that every step bears on; the ground when absent.
 */
export function playGait({ root, plan, on }: { root: IGaitRoot; plan: IGaitPlan; on?: string }): ITravelPlan {
  return {
    entry: placeLevel(root.position, root.heading, ORIGIN), exit: placeLevel(plan.end.position, plan.end.heading, ORIGIN),
    seconds: plan.seconds, plans: [{ start: 0, plan, lift: 0 }], footfalls: listFootfalls({ start: 0, plan }),
    carriage: ENTERED, ...(on !== undefined && { on }),
  };
}
