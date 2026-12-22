import type { IWearTie } from "../human-dressing/IWearTie";
import type { IBodyClearance } from "./IBodyClearance";

/** A slack tie between two actors, or between two parts of one, at an instant. */
export interface IBodyTie extends Pick<IWearTie, "from" | "to" | "length"> {
  readonly actors: readonly [from: IBodyClearance.IActor, to: IBodyClearance.IActor];
}
