import type { StationeryDrawFigures } from "./StationeryDrawFigures";
import type { StationeryDrawModel } from "./StationeryDrawModel";

export interface IStationeryDrawModel {
  name: StationeryDrawModel | undefined;
  figures: StationeryDrawFigures;
}
