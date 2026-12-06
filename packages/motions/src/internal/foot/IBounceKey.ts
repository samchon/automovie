import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";

/** A leg key and the toe flexion it needs. */
export interface IBounceKey {
  goal: IHumanLimbKey;
  flexion: number;
}
