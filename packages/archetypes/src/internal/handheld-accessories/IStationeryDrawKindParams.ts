import type { StationeryDrawKind } from "./StationeryDrawKind";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";
import type { IStationeryDrawKindModels } from "./IStationeryDrawKindModels";

/** One kind's parameters, offering only the models that kind reads. */
export interface IStationeryDrawKindParams<K extends StationeryDrawKind> extends Partial<
  Record<StationeryDrawDimension, number>
> {
  /** Selects the named construction and its measurement table. */
  kind: K;

  /**
   * Catalogue model for clipboard recipes. Other kinds have an empty model
   * table.
   */
  model?: IStationeryDrawKindModels[K];

  /** Scene object ID, defaulting to `stationery`. */
  id?: string;
}
