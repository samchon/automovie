import type { IAutoMovieMotionAdoptionConsumer } from "./IAutoMovieMotionAdoptionConsumer";
import type { IAutoMovieMotionResourceConsumer } from "./IAutoMovieMotionResourceConsumer";

/**
 * Typed production consumer address for one asset-ledger use. Actual consumers
 * decide which address kinds they admit.
 */
export type IAutoMovieAssetConsumer =
  | IAutoMovieAssetConsumer.IAudioCue
  | IAutoMovieAssetConsumer.IModel
  | IAutoMovieAssetConsumer.IModelResource
  | IAutoMovieAssetConsumer.IModelProxy
  | IAutoMovieAssetConsumer.IRenditionReference
  | IAutoMovieAssetConsumer.IMaterialTexture
  | IAutoMovieAssetConsumer.ISceneEnvironment
  | IAutoMovieAssetConsumer.IFont
  | IAutoMovieAssetConsumer.IDesignReference
  | IAutoMovieAssetConsumer.ISurfaceGraphic
  | IAutoMovieMotionResourceConsumer
  | IAutoMovieMotionAdoptionConsumer;

/** Named shapes of `IAutoMovieAssetConsumer`. */
export namespace IAutoMovieAssetConsumer {
  /** The `kind: "audio-cue"` variant of `IAutoMovieAssetConsumer`. */
  export interface IAudioCue {
    /** Film audio cue whose `asset` field names this path. */
    kind: "audio-cue";

    /** Exact audio cue id. */
    id: string;
  }

  /** The `kind: "model"` variant of `IAutoMovieAssetConsumer`. */
  export interface IModel {
    /** Model whose registered appearance consumes this model asset. */
    kind: "model";

    /** Exact model id. */
    id: string;
  }

  /** The `kind: "model-resource"` variant of `IAutoMovieAssetConsumer`. */
  export interface IModelResource {
    /** Sidecar or LOD bytes owned by one external-model asset. */
    kind: "model-resource";

    /** Exact path of the owning hero model asset. */
    id: string;
  }

  /** The `kind: "model-proxy"` variant of `IAutoMovieAssetConsumer`. */
  export interface IModelProxy {
    /** Byte-authored deterministic proxy owned by one external model. */
    kind: "model-proxy";

    /** Exact path of the owning hero model asset. */
    id: string;
  }

  /** The `kind: "rendition-reference"` variant of `IAutoMovieAssetConsumer`. */
  export interface IRenditionReference {
    /** Fixed non-collapsible role-specific reference for one repaint shot. */
    kind: "rendition-reference";

    /** Exact shot id. */
    id: string;
  }

  /** The `kind: "material-texture"` variant of `IAutoMovieAssetConsumer`. */
  export interface IMaterialTexture {
    /**
     * Image bound by one compiled material's PBR texture slots.
     *
     * The model owns this consumer address: one image can serve several slots
     * of several model materials (an ORM map carries occlusion, roughness and
     * metalness), without requiring a ledger entry for every slot using the
     * same bytes.
     */
    kind: "material-texture";

    /** Exact compiled model id whose materials bind this image. */
    id: string;
  }

  /** The `kind: "scene-environment"` variant of `IAutoMovieAssetConsumer`. */
  export interface ISceneEnvironment {
    /** Equirectangular image lighting the scene of one compiled shot. */
    kind: "scene-environment";

    /** Exact shot id whose scene environment names this image. */
    id: string;
  }

  /** The `kind: "font"` variant of `IAutoMovieAssetConsumer`. */
  export interface IFont {
    /**
     * Licensed TrueType font file a shot's `"asset"` font source names. Its
     * provenance must carry `license`, which font admission requires.
     */
    kind: "font";

    /** Exact font source id. */
    id: string;
  }

  /** The `kind: "design-reference"` variant of `IAutoMovieAssetConsumer`. */
  export interface IDesignReference {
    /**
     * Observed plan, section, elevation, detail, or generated design study.
     *
     * The observation document owns this byte use; several buildings may cite
     * readings from one sheet. Registration permits the document to cite exact
     * image bytes and does not convert those bytes into built geometry.
     */
    kind: "design-reference";

    /** Exact design-reference document id observing these bytes. */
    id: string;
  }

  /** The `kind: "surface-graphic"` variant of `IAutoMovieAssetConsumer`. */
  export interface ISurfaceGraphic {
    /**
     * Still image a surface graphic's `image` layer shows on a prop's face in
     * one compiled shot.
     */
    kind: "surface-graphic";

    /** Exact shot id whose surface graphics name this image. */
    id: string;
  }
}
