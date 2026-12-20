import type { StationeryDrawDimension } from "../../../internal/handheld-accessories/StationeryDrawDimension";
import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createPaperArchetype } from "../../../internal/handheld-accessories/createPaperArchetype";

/** Constructs a loose sheet or a map with a hinged panel. */
export namespace AutoMovieArchetypePaper {
  /** A sheet pinched 20 mm inside the near edge or a hinged two-layer map. */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, StationeryDrawDimension> {
    return createPaperArchetype(params, seed);
  }

  export type Format = "sheet" | "foldedMap";
  export type IParams = ISheetParams | IFoldedMapParams;

  /** Loose sheet with measured dimensions and mass. */
  export interface ISheetParams extends Record<Dimension, number> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    format?: "sheet";
  }

  /** The folded map retains the maker's footprint and a measured closed stack. */
  export interface IFoldedMapParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    format: "foldedMap";
    width?: number;
    length?: number;
    thickness: number;
    mass: number;
  }

  /** The loose sheet's near-edge `grip` and upward `face`. */
  export type SheetAffordance = "grip" | "face";

  /**
   * Width, length and closed thickness in metres. Whole prop mass is in
   * kilograms.
   */
  export type Dimension = "length" | "mass" | "thickness" | "width";

  /**
   * Common near `grip` and `face`, plus the map's `fold`, moving `fold-edge`
   * and fixed `support-grip`.
   */
  export type Affordance =
    | "grip"
    | "face"
    | "fold"
    | "fold-edge"
    | "support-grip";

  /** Format values accepted by `create`, in gallery order. */
  export const FORMATS: readonly Format[] = ["sheet", "foldedMap"];
}
