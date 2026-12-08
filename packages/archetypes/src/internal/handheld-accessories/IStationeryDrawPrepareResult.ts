import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { StationeryDrawAffordance } from "./StationeryDrawAffordance";
import type { StationeryDrawDimension } from "./StationeryDrawDimension";

/**
 * The applicable admitted dimensions and a builder carrying the same draw
 * provenance.
 */
export interface IStationeryDrawPrepareResult<
  Id extends StationeryDrawAffordance,
> {
  /** Model builder initialized with the owner's recorded dimensions. */
  builder: AutoMovieArchetypeBuilder<Id, StationeryDrawDimension>;

  /** Admitted dimensions supplied by that kind's bands and selected model. */
  d: Partial<Record<StationeryDrawDimension, number>>;
}
