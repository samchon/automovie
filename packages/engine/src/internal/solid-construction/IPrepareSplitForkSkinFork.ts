import type { IPrepareSplitForkSkinReading } from "./IPrepareSplitForkSkinReading";
import type { PrepareSplitForkSkinJet } from "./PrepareSplitForkSkinJet";
import type { PrepareSplitForkSkinPair } from "./PrepareSplitForkSkinPair";
import type { PrepareSplitForkSkinVec } from "./PrepareSplitForkSkinVec";

export interface IPrepareSplitForkSkinFork {
  origin: PrepareSplitForkSkinVec;
  normal: PrepareSplitForkSkinVec;
  plane: (value: PrepareSplitForkSkinVec) => PrepareSplitForkSkinPair;
  read: (value: PrepareSplitForkSkinJet, exactPhase?: number) => IPrepareSplitForkSkinReading;
  seamDistance: (station: number) => [number, number, number];
}
