import type { StationeryDrawDimension } from "./StationeryDrawDimension";

/** One clipboard model's correlated numbers in the declared dimension units. */
export type StationeryDrawFigures = Readonly<Partial<Record<StationeryDrawDimension, number>>>;
