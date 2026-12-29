import type {
  IAutoMovieMaterial,
  IAutoMovieMesh,
  IAutoMovieModelShape,
  IAutoMoviePartLayer,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Resolved active layers, expanded outer cover shape and face-group overrides (#8822). */
export interface IResolvedPartLayers<
  TShape extends IAutoMovieModelShape = IAutoMovieModelShape,
> {
  /** Base shape expanded by all valid whole-part physical `"cover"` thicknesses. */
  readonly shape: TShape;

  /** Exposed outermost physical substance (from outermost cover if any, else base). */
  readonly exposedSubstance: string | null;

  /** Cumulative outer radial/offset growth in metres from physical covers. */
  readonly totalCoverThickness: number;

  /** Annular physical mass items for each valid whole-part cover (core never double-counted). */
  readonly coverMasses: readonly {
    readonly substance: string;
    readonly thickness: number;
    readonly innerRadius: number;
    readonly outerRadius: number;
    readonly volume: number;
    readonly mass: number;
    readonly unitInertia: IAutoMovieVector3;
    readonly path: readonly (string | number)[];
  }[];

  /** Resolved whole-part visual coat/cover override fields (if any). */
  readonly wholeLook?: {
    readonly color?: string;
    readonly roughness?: number;
    readonly opacity?: number;
    readonly emissive?: IAutoMoviePartLayer.ICoat["emissive"];
    readonly decal?: true;
    readonly image?: IAutoMoviePartLayer.IImage;
  };

  /** Resolved outermost visual layer per named face (sorted ascending by order). */
  readonly faceVisuals: ReadonlyMap<string, IAutoMoviePartLayer>;

  /** Helper splitting a form mesh into disjoint material groups when face visuals or paint zones apply. */
  readonly splitMeshByGroups: (
    mesh: IAutoMovieMesh,
    faceGroups: readonly {
      readonly face: string;
      readonly zoneId?: string;
      readonly material?: string;
      readonly color?: string;
      readonly start: number;
      readonly count: number;
    }[],
    baseMaterial: IAutoMovieMaterial | null,
    partName: string,
  ) => readonly {
    readonly groupKey: string;
    readonly mesh: IAutoMovieMesh;
    readonly material: IAutoMovieMaterial | null;
    readonly face: string | null;
    readonly zoneId?: string;
    readonly uvSet?: number;
    readonly band?: readonly [number, number];
  }[] | null;

  /**
   * Helper splitting a cylinder/primitive with face-targeted layers into unwrapped
   * surface-metre drawing groups (seam-duplicated `(R * theta, y - y0)` on `"side"`).
   */
  readonly splitPrimitiveByGroups: (
    shape: IAutoMoviePrimitiveShape,
    baseMaterial: IAutoMovieMaterial | null,
    partName: string,
  ) => readonly {
    readonly groupKey: string;
    readonly mesh: IAutoMovieMesh;
    readonly material: IAutoMovieMaterial | null;
    readonly face: string | null;
    readonly zoneId?: string;
    readonly uvSet?: number;
    readonly band?: readonly [number, number];
  }[] | null;
}
