import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieCompiledPopulation,
  IAutoMovieConstraintError,
  IAutoMovieMaterializeCompiledPopulation,
  IAutoMovieResult,
  IAutoMovieSelectInstancePrototype,
} from "@automovie/interface";

import * as compiledLodModelDigestModule from "../internal/population-runtime/compiledLodModelDigest";
import * as compiledPopulationRepresentationModule from "../internal/population-runtime/compiledPopulationRepresentation";
import * as createCompiledSlotSummaryModule from "../internal/population-runtime/createCompiledSlotSummary";
import { gatherPopulations } from "../internal/population-runtime/gatherPopulations";
import * as instanceAddressModule from "../internal/population-runtime/instanceAddress";
import * as instanceAddressSlotModule from "../internal/population-runtime/instanceAddressSlot";
import * as materializeCompiledPopulationModule from "../internal/population-runtime/materializeCompiledPopulation";
import * as maximumInstanceScaleModule from "../internal/population-runtime/maximumInstanceScale";
import * as populationInventoryModule from "../internal/population-runtime/populationInventory";
import * as populationRoomModule from "../internal/population-runtime/populationRoom";
import { preparePopulationQueries } from "../internal/population-runtime/preparePopulationQueries";
import * as preparePopulationSlotModule from "../internal/population-runtime/preparePopulationSlot";
import * as prepareSelectInstancePrototypeModule from "../internal/population-runtime/prepareSelectInstancePrototype";
import * as seatPlacePopulationModule from "../internal/population-runtime/seatPlacePopulation";
import * as selectInstancePrototypeModule from "../internal/population-runtime/selectInstancePrototype";
import * as summarizeCompiledSlotChunksModule from "../internal/population-runtime/summarizeCompiledSlotChunks";
import * as summarizeCompiledSlotRangeModule from "../internal/population-runtime/summarizeCompiledSlotRange";
import { evaluateConstraint } from "../internal/validation-diagnostics/evaluateConstraint";

/** Seeded populations and the readers of their members. */
export namespace AutoMovieGeometryPopulationRuntime {
  export const instanceAddress = instanceAddressModule.instanceAddress;
  export const instanceAddressSlot = instanceAddressSlotModule.instanceAddressSlot;
  export const prepareQueries = preparePopulationQueries;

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
    return gatherPopulations((tell) => populationInventoryModule.populationInventory(input, tell));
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
          selectInstancePrototypeModule.selectInstancePrototype(source, index, explicit),
        )
      : gatherPopulations((tell) => selectInstancePrototypeModule.selectInstancePrototype(source, index, explicit, tell));
  }
  export const maximumInstanceScale = maximumInstanceScaleModule.maximumInstanceScale;
  export const materializeCompiledPopulation = materializeCompiledPopulationModule.materializeCompiledPopulation;
  export const preparePopulationSlot = preparePopulationSlotModule.preparePopulationSlot;
  export const populationRoom = populationRoomModule.populationRoom;
  export const compiledLodModelDigest = compiledLodModelDigestModule.compiledLodModelDigest;
  export const createCompiledSlotSummary = createCompiledSlotSummaryModule.createCompiledSlotSummary;
  export const compiledPopulationRepresentation = compiledPopulationRepresentationModule.compiledPopulationRepresentation;
  export const prepareSelectInstancePrototype = prepareSelectInstancePrototypeModule.prepareSelectInstancePrototype;
  export const seatPlacePopulation = seatPlacePopulationModule.seatPlacePopulation;
  export const summarizeCompiledSlotChunks = summarizeCompiledSlotChunksModule.summarizeCompiledSlotChunks;
  export const summarizeCompiledSlotRange = summarizeCompiledSlotRangeModule.summarizeCompiledSlotRange;
}
