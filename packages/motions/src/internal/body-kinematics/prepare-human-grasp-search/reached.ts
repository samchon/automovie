import type { GraspReach } from "./GraspReach";
import type { IBest } from "./IBest";

/** Keep the use reader only after the search has reached its key. */
export function reached({ reach, use }: IBest): GraspReach {
  return reach === undefined || use === undefined ? reach! : { ...reach, use };
}
