import type {
  IAutoMovieColor,
  IAutoMoviePartCoat,
  IAutoMoviePartLayer,
} from "@automovie/interface";

/**
 * Pure per-leaf visual look fields extracted before structural assembly (#8822).
 *
 * Kept strictly separate from structural geometry, substance, cover thickness and mass
 * inputs so editing a swatch, roughness, opacity, emissive, `paintZones`, or `"coat"`
 * layer backdates `partModel.structure` and skips `assemblePartModel` / `buildForms`.
 */
export interface IPartLookEntry {
  readonly coat?: IAutoMoviePartCoat;
  readonly material?: string;
  readonly color?: string;
  /** Linear RGBA takes precedence over the element swatch, before layer colours. */
  readonly baseColor?: IAutoMovieColor;
  readonly opacity?: number;
  readonly roughness?: number;
  readonly metallic?: number;
  readonly emissive?: IAutoMovieColor;
  readonly decal?: true;
  readonly paintZones?: readonly {
    readonly id: string;
    readonly segment: string;
    readonly material?: string;
    readonly color?: string;
  }[];
  readonly layers?: readonly IAutoMoviePartLayer[];
}
