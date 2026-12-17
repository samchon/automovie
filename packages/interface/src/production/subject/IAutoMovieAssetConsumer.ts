import type { IAutoMovieAssetConsumerAudioCue } from "../delivery/IAutoMovieAssetConsumerAudioCue";
import type { IAutoMovieAssetConsumerModelResource } from "../delivery/IAutoMovieAssetConsumerModelResource";
import type { IAutoMovieMotionResourceConsumer } from "../delivery/IAutoMovieMotionResourceConsumer";
import type { IAutoMovieAssetConsumerDesignReference } from "./IAutoMovieAssetConsumerDesignReference";
import type { IAutoMovieAssetConsumerFont } from "./IAutoMovieAssetConsumerFont";
import type { IAutoMovieAssetConsumerMaterialTexture } from "./IAutoMovieAssetConsumerMaterialTexture";
import type { IAutoMovieAssetConsumerModel } from "./IAutoMovieAssetConsumerModel";
import type { IAutoMovieAssetConsumerModelProxy } from "./IAutoMovieAssetConsumerModelProxy";
import type { IAutoMovieAssetConsumerRenditionReference } from "./IAutoMovieAssetConsumerRenditionReference";
import type { IAutoMovieAssetConsumerSceneEnvironment } from "./IAutoMovieAssetConsumerSceneEnvironment";
import type { IAutoMovieAssetConsumerSurfaceGraphic } from "./IAutoMovieAssetConsumerSurfaceGraphic";
import type { IAutoMovieMotionAdoptionConsumer } from "./IAutoMovieMotionAdoptionConsumer";

/**
 * Typed production consumer address for one asset-ledger use. Actual consumers
 * decide which address kinds they admit.
 */
export type IAutoMovieAssetConsumer =
  | IAutoMovieAssetConsumerAudioCue
  | IAutoMovieAssetConsumerModel
  | IAutoMovieAssetConsumerModelResource
  | IAutoMovieAssetConsumerModelProxy
  | IAutoMovieAssetConsumerRenditionReference
  | IAutoMovieAssetConsumerMaterialTexture
  | IAutoMovieAssetConsumerSceneEnvironment
  | IAutoMovieAssetConsumerFont
  | IAutoMovieAssetConsumerDesignReference
  | IAutoMovieAssetConsumerSurfaceGraphic
  | IAutoMovieMotionResourceConsumer
  | IAutoMovieMotionAdoptionConsumer;
