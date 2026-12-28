import type {
  IAutoMovieGeometry,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * Per-part naming, bone attachment, local placement and direct geometry metadata
 * carried by generated parts lowered into the shared model assembly runtime.
 */
export interface IModelPartBinding {
  /** Published part label, or `null` when explicitly unnamed. */
  readonly name?: string | null;

  /** Rig link id carrying this part rigidly, or `null` for root or skinned geometry. */
  readonly attachedBone?: string | null;

  /** Local transform relative to `attachedBone` or the model root, or `null` for identity. */
  readonly transform?: IAutoMovieTransform | null;

  /** Part explicitly uses the renderer's default material (`null`) without an inline swatch. */
  readonly unmaterialized?: true;

  /** Prebuilt geometry outside `IAutoMovieModelShape` (such as a plane primitive or bicubic atlas). */
  readonly geometry?: IAutoMovieGeometry;
}
