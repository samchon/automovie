import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

import { PAPER_COLORS } from "../../../internal/handheld-accessories/PAPER_COLORS";
import { STATIONERY_DRAW_BANDS } from "../../../internal/handheld-accessories/STATIONERY_DRAW_BANDS";
import { STATIONERY_DRAW_UNITS } from "../../../internal/handheld-accessories/STATIONERY_DRAW_UNITS";
import type { StationeryDrawDimension } from "../../../internal/handheld-accessories/StationeryDrawDimension";
import { createPaperArchetype } from "../../../internal/handheld-accessories/createPaperArchetype";

/** Constructs a loose sheet or a map with hinged panels. */
export namespace AutoMovieArchetypePaper {
  /**
   * A sheet pinched inside its near edge, or a map folded to and fro in panels.
   *
   * @param params The format with its measurements, source location and optional
   *   scene id.
   * @param seed Selects a map's unstated footprint.
   * @returns The declaration of the sheet or the folded map.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, StationeryDrawDimension> {
    return createPaperArchetype(params, seed);
  }

  export type Format = "sheet" | "foldedMap";
  export type IParams = ISheetParams | IFoldedMapParams;

  /** What of a sheet or a map has a colour of its own. */
  export type Colored = keyof typeof PAPER_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = PAPER_COLORS;

  /** Loose sheet with measured dimensions and mass. */
  export interface ISheetParams extends Record<Dimension, number> {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    format: "sheet";

    /** The pinch from the near edge, metres; 2 cm when absent. */
    pinch?: number;

    /** What was measured of the paper; absent, the sheet is stiff. */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * A map folded into a measured closed stack. Its folded width and length are
   * the author's, or a maker's regional map where the author states none.
   */
  export interface IFoldedMapParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    format: "foldedMap";

    /**
     * Layers the map is folded into, side by side when unfolded; 2 when absent.
     *
     * @type uint32
     * @minimum 2
     */
    panels?: number;
    width?: number;
    length?: number;
    thickness: number;
    mass: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The loose sheet's near-edge `grip` and upward `face`. */
  export type SheetAffordance = "grip" | "face";

  /**
   * Width, length and closed thickness in metres. Whole prop mass is in
   * kilograms.
   */
  export type Dimension = "length" | "mass" | "thickness" | "width";

  /**
   * Common near `grip` and `face`, plus the map's creases, the last panel's
   * moving `foldEdge` and the fixed `supportGrip`. `fold` is the lowest
   * crease, at `+X`; `fold-2` is the next above, at `-X`, and so on, each riding
   * the one below.
   */
  export type Affordance =
    | "grip"
    | "face"
    | "fold"
    | `fold-${number}`
    | "foldEdge"
    | "supportGrip";

  /** Format values accepted by `create`. */
  export const FORMATS: readonly Format[] = ["sheet", "foldedMap"];

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { format: FORMATS } as const;

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STATIONERY_DRAW_UNITS;

  /** The published size of a folded map. The author states every size of a sheet. */
  export const BANDS: Readonly<
    Record<Format, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = {
    sheet: STATIONERY_DRAW_BANDS.paper,
    foldedMap: STATIONERY_DRAW_BANDS.map,
  };

  /**
   * Reference specimen measurements for each paper format, for display and for
   * callers without a measured sheet or map.
   */
  export const REFERENCE: Readonly<{
    sheet: Readonly<Record<Dimension, number>>;
    foldedMap: Readonly<Pick<IFoldedMapParams, "thickness" | "mass">>;
  }> = {
    sheet: { width: 0.21, length: 0.297, thickness: 0.0001, mass: 0.00499 },
    foldedMap: { thickness: 0.007, mass: 0.089 },
  };
}
