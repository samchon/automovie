import type { IStationeryDrawKindParams } from "./IStationeryDrawKindParams";
import type { StationeryDrawKind } from "./StationeryDrawKind";

/**
 * Saved kind, optional scene ID and compatible fixed dimensions or clipboard
 * model.
 */
export type IStationeryDrawParams = {
  [K in StationeryDrawKind]: IStationeryDrawKindParams<K>;
}[StationeryDrawKind];
