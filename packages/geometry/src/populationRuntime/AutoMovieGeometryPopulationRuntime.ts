import type {
  IAutoMovieCompiledInstancePrototype,
  IAutoMovieConstraintError,
  IAutoMovieResult,
  IAutoMovieSelectInstancePrototype,
} from "@automovie/interface";

import { compiledFormationSlot as internalCompiledFormationSlot } from "../internal/population-runtime/compiledFormationSlot";
import { compiledLodModelDigest as internalCompiledLodModelDigest } from "../internal/population-runtime/compiledLodModelDigest";
import { compiledPopulationRepresentation as internalCompiledPopulationRepresentation } from "../internal/population-runtime/compiledPopulationRepresentation";
import { createCompiledSlotSummary as internalCreateCompiledSlotSummary } from "../internal/population-runtime/createCompiledSlotSummary";
import { gatherPopulations } from "../internal/population-runtime/gatherPopulations";
import { instanceAddress as address } from "../internal/population-runtime/instanceAddress";
import { instanceAddressSlot as slot } from "../internal/population-runtime/instanceAddressSlot";
import { materializeCompiledFormation as internalMaterializeCompiledFormation } from "../internal/population-runtime/materializeCompiledFormation";
import { materializeCompiledFormationInventory as formations } from "../internal/population-runtime/materializeCompiledFormationInventory";
import { materializeCompiledInstanceSet as internalMaterializeCompiledInstanceSet } from "../internal/population-runtime/materializeCompiledInstanceSet";
import { materializeCompiledInstanceSetInventory as instances } from "../internal/population-runtime/materializeCompiledInstanceSetInventory";
import { maximumInstanceScale as bound } from "../internal/population-runtime/maximumInstanceScale";
import { prepareCompiledFormationSlot as internalPrepareCompiledFormationSlot } from "../internal/population-runtime/prepareCompiledFormationSlot";
import { prepareInstanceSlot as internalPrepareInstanceSlot } from "../internal/population-runtime/prepareInstanceSlot";
import { preparePopulationQueries as queries } from "../internal/population-runtime/preparePopulationQueries";
import { prepareSelectInstancePrototype as internalPrepareSelectInstancePrototype } from "../internal/population-runtime/prepareSelectInstancePrototype";
import { selectInstancePrototype as choose } from "../internal/population-runtime/selectInstancePrototype";
import { summarizeCompiledSlotChunks as internalSummarizeCompiledSlotChunks } from "../internal/population-runtime/summarizeCompiledSlotChunks";
import { summarizeCompiledSlotRange as internalSummarizeCompiledSlotRange } from "../internal/population-runtime/summarizeCompiledSlotRange";
import { evaluateConstraint } from "../internal/validation-diagnostics/evaluateConstraint";

/** Seeded population layouts and their retained slot readers. */
export namespace AutoMovieGeometryPopulationRuntime {
  export const instanceAddress = address;
  export const instanceAddressSlot = slot;
  export const prepareQueries = queries;

  /**
   * Compile each named formation once in code-unit order. Beside findings the
   * value holds every formation as it can be placed; only one without a member
   * is left out.
   */
  export function formationInventory(input: Parameters<typeof formations>[0]) {
    return gatherPopulations((tell) => formations(input, tell));
  }

  /**
   * Compile each named instance set once in code-unit order. Beside findings the
   * value holds every set with as many members as have a place; only one without
   * any is left out.
   */
  export function instanceInventory(input: Parameters<typeof instances>[0]) {
    return gatherPopulations((tell) => instances(input, tell));
  }

  /**
   * Select a named or weighted prototype for one member. A wrong name or weight is
   * told beside the choice that is left; an empty table has none.
   */
  export function selectInstancePrototype<T extends Pick<IAutoMovieCompiledInstancePrototype, "id" | "model" | "weight">>(
    source: IAutoMovieSelectInstancePrototype.IInstanceSet<T>, index: number, explicit?: string,
  ): IAutoMovieResult<T, IAutoMovieConstraintError, T | null> {
    return source.prototypes.length === 0
      ? evaluateConstraint("$input.prototypes", () =>
          choose(source, index, explicit),
        )
      : gatherPopulations((tell) => choose(source, index, explicit, tell));
  }
  export const maximumInstanceScale = bound;
  export const prepareCompiledFormationSlot = internalPrepareCompiledFormationSlot;
  export const compiledFormationSlot = internalCompiledFormationSlot;
  export const materializeCompiledFormation = internalMaterializeCompiledFormation;
  export const compiledLodModelDigest = internalCompiledLodModelDigest;
  export const createCompiledSlotSummary = internalCreateCompiledSlotSummary;
  export const compiledPopulationRepresentation = internalCompiledPopulationRepresentation;
  export const prepareSelectInstancePrototype = internalPrepareSelectInstancePrototype;
  export const summarizeCompiledSlotChunks = internalSummarizeCompiledSlotChunks;
  export const materializeCompiledInstanceSet = internalMaterializeCompiledInstanceSet;
  export const prepareInstanceSlot = internalPrepareInstanceSlot;
  export const summarizeCompiledSlotRange = internalSummarizeCompiledSlotRange;
}
