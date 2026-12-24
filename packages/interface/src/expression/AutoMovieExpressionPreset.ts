/**
 * Closed VRM 1.0 preset names for emotions, visemes and eye controls.
 *
 * A preset gives coarse intent and ARKit channels fine coefficients.
 * `applyExpression` writes a non-neutral preset's name and expands its
 * illustrative ARKit table at clamped intensity; explicit blendshape weights
 * then replace expanded values. Neutral adds no weights, and absent morph
 * targets stay absent. `validateExpression` refuses unknown preset names.
 *
 * Reference: VRM 1.0 expressions, https://vrm.dev/en/vrm/vrm_features/
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export type AutoMovieExpressionPreset =
  // emotion
  | "neutral"
  | "happy"
  | "angry"
  | "sad"
  | "relaxed"
  | "surprised"
  // lip-sync visemes
  | "aa"
  | "ih"
  | "ou"
  | "ee"
  | "oh"
  // eyes
  | "blink"
  | "blinkLeft"
  | "blinkRight"
  | "lookUp"
  | "lookDown"
  | "lookLeft"
  | "lookRight";
