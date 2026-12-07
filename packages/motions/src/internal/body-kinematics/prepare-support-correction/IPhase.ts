import type {
  prepareHumanBodyFitFit,
} from "../../body-fit/prepareHumanBodyFitFit";
import type { IContact } from "./IContact";

export interface IPhase {
  active: readonly IContact[];
  bearing: readonly IContact[];
  fit: ReturnType<typeof prepareHumanBodyFitFit>;
}
