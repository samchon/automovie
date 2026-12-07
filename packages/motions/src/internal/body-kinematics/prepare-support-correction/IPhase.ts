import type { IContact } from "./IContact";
import type {
  prepareHumanBodyFitFit,
} from "../../body-fit/prepareHumanBodyFitFit";

export interface IPhase {
  active: readonly IContact[];
  bearing: readonly IContact[];
  fit: ReturnType<typeof prepareHumanBodyFitFit>;
}
