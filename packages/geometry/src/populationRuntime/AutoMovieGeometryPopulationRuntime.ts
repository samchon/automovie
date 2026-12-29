import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledPopulation,
  IAutoMovieConstraintError,
  IAutoMovieMaterializeCompiledPopulation,
  IAutoMovieResult,
  IAutoMovieSelectInstancePrototype,
} from "@automovie/interface";

import { compiledLodModelDigest as internalCompiledLodModelDigest } from "../internal/population-runtime/compiledLodModelDigest";
import { compiledPopulationRepresentation as internalCompiledPopulationRepresentation } from "../internal/population-runtime/compiledPopulationRepresentation";
import { createCompiledSlotSummary as internalCreateCompiledSlotSummary } from "../internal/population-runtime/createCompiledSlotSummary";
import { gatherPopulations } from "../internal/population-runtime/gatherPopulations";
import { instanceAddress as address } from "../internal/population-runtime/instanceAddress";
import { instanceAddressSlot as slot } from "../internal/population-runtime/instanceAddressSlot";
import { materializeCompiledPopulation as internalMaterializeCompiledPopulation } from "../internal/population-runtime/materializeCompiledPopulation";
import { maximumInstanceScale as bound } from "../internal/population-runtime/maximumInstanceScale";
import { populationInventory as inventory } from "../internal/population-runtime/populationInventory";
import { populationRoom as room } from "../internal/population-runtime/populationRoom";
import { preparePopulationQueries as queries } from "../internal/population-runtime/preparePopulationQueries";
import { preparePopulationSlot as internalPreparePopulationSlot } from "../internal/population-runtime/preparePopulationSlot";
import { prepareSelectInstancePrototype as internalPrepareSelectInstancePrototype } from "../internal/population-runtime/prepareSelectInstancePrototype";
import { seatPlacePopulation as internalSeatPlacePopulation } from "../internal/population-runtime/seatPlacePopulation";
import { selectInstancePrototype as choose } from "../internal/population-runtime/selectInstancePrototype";
import { summarizeCompiledSlotChunks as internalSummarizeCompiledSlotChunks } from "../internal/population-runtime/summarizeCompiledSlotChunks";
import { summarizeCompiledSlotRange as internalSummarizeCompiledSlotRange } from "../internal/population-runtime/summarizeCompiledSlotRange";
import { evaluateConstraint } from "../internal/validation-diagnostics/evaluateConstraint";

/** Seeded populations and the readers of their members. */
export namespace AutoMovieGeometryPopulationRuntime {
  export const instanceAddress = address;
  export const instanceAddressSlot = slot;
  export const prepareQueries = queries;

  /**
   * Compile each population once in code-unit order of its id. Beside findings
   * the value holds every population with as many members as have a place; only
   * one without any is left out.
   */
  export function populationInventory(
    input: IAutoMovieMaterializeCompiledPopulation.IInventoryProps,
  ): IAutoMovieResult<
    Readonly<Record<string, IAutoMovieCompiledPopulation>>,
    IAutoMovieConstraintError,
    Readonly<Record<string, IAutoMovieCompiledPopulation>>
  > {
    return gatherPopulations((tell) => inventory(input, tell));
  }

  /**
   * Select a named or weighted prototype for one member. A wrong name or weight is
   * told beside the choice that is left; an empty table has none.
   */
  export function selectInstancePrototype<T extends Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">>(
    source: IAutoMovieSelectInstancePrototype.IPopulation<T>, index: number, explicit?: string,
  ): IAutoMovieResult<T, IAutoMovieConstraintError, T | null> {
    return source.prototypes.length === 0
      ? evaluateConstraint("$input.prototypes", () =>
          choose(source, index, explicit),
        )
      : gatherPopulations((tell) => choose(source, index, explicit, tell));
  }
  export const maximumInstanceScale = bound;
  export const materializeCompiledPopulation = internalMaterializeCompiledPopulation;
  export const preparePopulationSlot = internalPreparePopulationSlot;
  export const populationRoom = room;
  export const compiledLodModelDigest = internalCompiledLodModelDigest;
  export const createCompiledSlotSummary = internalCreateCompiledSlotSummary;
  export const compiledPopulationRepresentation = internalCompiledPopulationRepresentation;
  export const prepareSelectInstancePrototype = internalPrepareSelectInstancePrototype;
  export const seatPlacePopulation = internalSeatPlacePopulation;
  export const summarizeCompiledSlotChunks = internalSummarizeCompiledSlotChunks;
  export const summarizeCompiledSlotRange = internalSummarizeCompiledSlotRange;
}
