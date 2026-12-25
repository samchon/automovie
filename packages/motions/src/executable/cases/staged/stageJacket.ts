import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { here } from "../../../internal/test/here";

/**
 * The model `jacket`, whose fronts and sleeves are limp cloth. Its back and its collar keep their form.
 *
 * All sizes are chosen.
 */
export function stageJacket(more: stageJacket.ISizes = {}): IAutoMovieModelDeclaration {
  return AutoMovieArchetypeStageJacket.create({
    location: here(), id: "jacket", mass: 0.46, width: 0.39, depth: 0.3, sleeveWidth: 0.19, sleeveLength: 0.04, length: 0.48, zipTravel: stageJacket.ZIP, ...more,
    sheet: { fabric: { bending: 2e-4 }, source: "Chosen for a jacket of lined cotton" },
  });
}
export namespace stageJacket {
  /** Metres from the open zip to its upper stop. */
  export const ZIP: number = 0.15;

  /** What differs from its usual size, metres. */
  export interface ISizes {
    readonly width?: number;
    readonly depth?: number;
    readonly sleeveWidth?: number;
    readonly length?: number;
  }
}
