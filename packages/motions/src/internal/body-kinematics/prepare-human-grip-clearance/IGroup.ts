import type { prepareHumanGripPhalanges } from "../prepareHumanGripPhalanges";

/** Phalanges that sink alike, and how deep. */
export interface IGroup {
  phalanges: ReturnType<typeof prepareHumanGripPhalanges>;
  by: number;
}
