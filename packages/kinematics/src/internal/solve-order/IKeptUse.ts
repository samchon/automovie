import type { AutoMovieKinematicsValueOrder } from "../../services/AutoMovieKinematicsValueOrder";

/** One value that a statement keeps, with what decides it. */
export interface IKeptUse extends AutoMovieKinematicsValueOrder.IUse {
  /** Number of the moment from which it is kept. */
  readonly moment: number;

  /** Numbers of the statements that decide it at this moment, rising. */
  readonly statements: readonly number[];
}
