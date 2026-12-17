import type { prepareRoutedHumanTravel } from "../gait-admission/prepareRoutedHumanTravel";
import type { IPlannedHumanRouteLeg } from "./IPlannedHumanRouteLeg";

/** The entry measurement owns its findings even when a live route must be read again. */
export interface IHumanTravelOpening {
  readonly measured: ReturnType<ReturnType<typeof prepareRoutedHumanTravel>>;
  readonly fixed?: IPlannedHumanRouteLeg;
}
