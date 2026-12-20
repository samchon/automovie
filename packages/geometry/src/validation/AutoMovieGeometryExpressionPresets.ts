import type { AutoMovieExpressionPreset } from "@automovie/interface";

import { EXPRESSION_PRESETS } from "../internal/shape-validation/EXPRESSION_PRESETS";

/**
 * The VRM expression presets an expression may name and the viewer writes to
 * morph targets.
 */
export const AutoMovieGeometryExpressionPresets: ReadonlySet<AutoMovieExpressionPreset> =
  EXPRESSION_PRESETS;
