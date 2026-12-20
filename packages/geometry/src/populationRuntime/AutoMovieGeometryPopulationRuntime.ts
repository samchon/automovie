import { summarizeCompiledSlotRange as internalSummarizeCompiledSlotRange } from "../internal/population-runtime/summarizeCompiledSlotRange";
import { prepareInstanceSlot as internalPrepareInstanceSlot } from "../internal/population-runtime/prepareInstanceSlot";
import { materializeCompiledInstanceSet as internalMaterializeCompiledInstanceSet } from "../internal/population-runtime/materializeCompiledInstanceSet";
import { summarizeCompiledSlotChunks as internalSummarizeCompiledSlotChunks } from "../internal/population-runtime/summarizeCompiledSlotChunks";
import { prepareSelectInstancePrototype as internalPrepareSelectInstancePrototype } from "../internal/population-runtime/prepareSelectInstancePrototype";
import { compiledPopulationRepresentation as internalCompiledPopulationRepresentation } from "../internal/population-runtime/compiledPopulationRepresentation";
import { createCompiledSlotSummary as internalCreateCompiledSlotSummary } from "../internal/population-runtime/createCompiledSlotSummary";
import { compiledLodModelDigest as internalCompiledLodModelDigest } from "../internal/population-runtime/compiledLodModelDigest";
import { materializeCompiledFormation as internalMaterializeCompiledFormation } from "../internal/population-runtime/materializeCompiledFormation";
import { compiledFormationSlot as internalCompiledFormationSlot } from "../internal/population-runtime/compiledFormationSlot";
import { prepareCompiledFormationSlot as internalPrepareCompiledFormationSlot } from "../internal/population-runtime/prepareCompiledFormationSlot";
import { maximumInstanceScale as bound } from "../internal/population-runtime/maximumInstanceScale";

/** Seeded population layouts and their retained slot readers. */
export namespace AutoMovieGeometryPopulationRuntime {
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
