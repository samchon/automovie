import type { IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { IGaitMotion } from "../human-gait/IGaitMotion";
import { placeLevel } from "../human-gait/placeLevel";
import { prepareGuide } from "../human-gait/prepareGuide";
import type { ITravelPlan } from "./ITravelPlan";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Read the level root of a route at a second from its start, at rest before and after it. */
export function readTravelRoot({ entry, exit, seconds, plans }: ITravelPlan, second: number): IAutoMovieRigidTransform {
  if (second <= 0) return entry;
  if (second >= seconds) return exit;
  const { start, plan }: ITravelPlan["plans"][number] = plans.filter((one): boolean => one.start <= second).at(-1)!;
  const { position, heading }: IGaitMotion = prepareGuide(plan.guide)(second - start);
  return placeLevel(position, heading, ORIGIN);
}
