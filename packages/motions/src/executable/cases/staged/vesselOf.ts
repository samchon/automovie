import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import type { IAutoMoviePartModel } from "@automovie/interface";

import { partModel } from "./partModel";

/**
 * A drinking vessel of the published sizes of its kind. A scene states only its kilograms with
 * what is in it, since these references have no mass.
 */
export function vesselOf(kind: vesselOf.Kind, id: string = kind, mass: number = MASSES[kind]): IAutoMoviePartModel {
  return partModel(id, AutoMovieArchetypeDrinkware.part({ kind, kg: mass }));
}
export namespace vesselOf {
  export type Kind = "mug" | "glass" | "wineGlass" | "waterBottle";

  /** Metres from the middle line of a vessel to its side, as its reference states them. */
  export function radius(kind: Kind): number {
    return AutoMovieArchetypeDrinkware.REFERENCE[kind].diameter! / 2;
  }

  /** Metres from the middle line of a mug's handle to its surface. */
  export const HANDLE: number = AutoMovieArchetypeDrinkware.REFERENCE.mug.handleDiameter! / 2;
}

/** Kilograms of each empty one, chosen. */
const MASSES: Readonly<Record<vesselOf.Kind, number>> = { mug: 0.31, glass: 0.23, wineGlass: 0.18, waterBottle: 0.023 };
