import type { IMatKey } from "./IMatKey";
import type { MatFamily } from "./MatFamily";

/** A mat exercise: the family it rests in and one repetition's keys. */
export interface IMatRow {
  /** The resting support the repetitions start from and return to. */
  family: MatFamily;

  /** The keys of one repetition, in order. */
  cycle: readonly IMatKey[];

  /** Return to the family's rest after the last repetition. */
  close?: boolean;
}
