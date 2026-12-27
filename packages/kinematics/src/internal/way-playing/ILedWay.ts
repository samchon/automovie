import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IPasses } from "../leg-solving/IPasses";
import type { IPlayedWay } from "./IPlayedWay";

/** Where a declared way leads its frame in the world in one movement. */
export interface ILedWay {
  /** The way over its time. */
  readonly played: IPlayedWay;

  /** Where its frame has to be. */
  readonly wanted: AutoMovieKinematicsBaseChecking.IWanted;

  /** What was told while it was written. Whoever takes it over tells it again. */
  readonly told: readonly Parameters<IPasses["tell"]>[];
}
