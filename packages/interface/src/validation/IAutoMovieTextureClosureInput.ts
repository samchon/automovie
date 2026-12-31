import type { IAutoMovieImage } from "../material/IAutoMovieImage";
import type { IAutoMovieMaterial } from "../material/IAutoMovieMaterial";
import type { IAutoMovieAssetProvenance } from "../production/subject/IAutoMovieAssetProvenance";
import type { IAutoMovieSceneEnvironmentUse } from "./IAutoMovieSceneEnvironmentUse";
import type { IAutoMovieSurfaceGraphicImageUse } from "./IAutoMovieSurfaceGraphicImageUse";
import type { IAutoMovieTextureImageFacts } from "./IAutoMovieTextureImageFacts";

/** All authored uses, ledger rows and supplied image facts for texture closure. */
export interface IAutoMovieTextureClosureInput {
  /** Exact production id whose ledger entries authorize these uses. */
  production: string;

  /** Compiled models whose materials bind PBR images. */
  models: readonly IAutoMovieTextureClosureInput.IModel[];

  /** Compiled shots whose scenes bind image lighting. */
  scenes: readonly IAutoMovieSceneEnvironmentUse[];

  /** Images compiled shots show through surface graphics; omitted means none. */
  surfaceImages?: readonly IAutoMovieSurfaceGraphicImageUse[];

  /** The project asset ledger, exactly as the manifest holds it. */
  assets: readonly IAutoMovieAssetProvenance[];

  /**
   * Resolve supplied image-header facts for an authored asset path, including
   * an unregistered scene reference, or return undefined for unavailable
   * facts.
   */
  facts: (asset: string) => IAutoMovieTextureImageFacts | undefined;
}

export namespace IAutoMovieTextureClosureInput {
  /** The part of a compiled model needed to resolve its image references. */
  export interface IModel {
    readonly id: string;
    readonly materials: readonly IAutoMovieMaterial[];
    readonly images?: readonly Pick<IAutoMovieImage, "id">[];
  }

  /** All bindings of a prepared edit, including its layers and timed layouts. */
  export type IInventory = Pick<
    IAutoMovieTextureClosureInput,
    "models" | "scenes" | "surfaceImages"
  >;

  /**
   * One edit may share its ledger with others. Check each binding without
   * inferring that a use absent from this edit is stale across the production.
   */
  export interface ISequence extends Omit<IAutoMovieTextureClosureInput, "facts"> {
    /** Read each registered project image once. A rejection tells why the file was unavailable. */
    readFacts(asset: string): Promise<IAutoMovieTextureImageFacts | undefined>;

    /** Report a project graphic that passed this shot's use, header and colour checks. */
    admitGraphic?(shot: string, asset: string): void;
  }
}
