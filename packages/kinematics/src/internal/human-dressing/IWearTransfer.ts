import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IGripWindow } from "../human-custody/IGripWindow";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IWearTie } from "./IWearTie";

export interface IWearTransfer {
  /** The attachment that the transfer ends. */
  readonly previous: Reader.ICustody;
  /** The hold in which a hand lifts a worn prop off. */
  readonly pickup?: { readonly custody: Reader.ICustody; readonly grip: IGripWindow };
  /** The grip of a second hand that joins the one carrying the prop. */
  readonly joining?: Reader.IContact;
  /** What ties the worn prop to another bone for as long as it is worn. */
  readonly tie?: Omit<IWearTie, "end">;
  readonly worn: Reader.ICustody;
  readonly bearing: Reader.IContact;
  readonly arms: readonly IGoalTrack[];
}
