import { ARKIT_CHANNELS as internalARKIT_CHANNELS } from "../internal/shape-validation/ARKIT_CHANNELS";
import { EXPRESSION_PRESETS as internalEXPRESSION_PRESETS } from "../internal/shape-validation/EXPRESSION_PRESETS";
import { appendMeshTopology as internalAppendMeshTopology } from "../internal/shape-validation/appendMeshTopology";

/** Shared shape validation operations. */
export namespace AutoMovieGeometryShapeValidationOperations {
  export const ARKIT_CHANNELS = internalARKIT_CHANNELS;
  export const EXPRESSION_PRESETS = internalEXPRESSION_PRESETS;
  export const appendMeshTopology = internalAppendMeshTopology;
}
