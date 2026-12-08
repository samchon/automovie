import type { IStationeryDrawKindModels } from "./IStationeryDrawKindModels";
import type { StationeryDrawKind } from "./StationeryDrawKind";

/** Esselte A4 model labels `56055` and `604037`. */
export type StationeryDrawModel = IStationeryDrawKindModels[StationeryDrawKind];
