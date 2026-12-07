import type { StationeryDrawKind } from "./StationeryDrawKind";
import type { IStationeryDrawKindParams } from "./IStationeryDrawKindParams";

/**
 * Saved kind, optional scene ID and compatible fixed dimensions or clipboard
 * model.
 */
export type IStationeryDrawParams = {
  [K in StationeryDrawKind]: IStationeryDrawKindParams<K>;
}[StationeryDrawKind];
