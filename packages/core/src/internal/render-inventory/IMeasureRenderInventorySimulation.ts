import type { IAutoMovieRenderWaterBody } from "@automovie/interface";

/** Calculated simulation geometry, fluid state and unmeasured prototypes. */
export interface IMeasureRenderInventorySimulation {
  triangles: number;
  vertices: number;
  drawCalls: number;
  instanceSlots: number;
  simulatedNodes: number;
  simulatedBytes: number;
  fluidCells: number;
  fluidParticles: number;
  unmeasured: string[];
  unsolved: IAutoMovieRenderWaterBody[];
}
