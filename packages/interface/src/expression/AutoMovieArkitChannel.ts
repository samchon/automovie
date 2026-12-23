/**
 * The closed set of ARKit's 52 facial blendshape channels.
 *
 * Names follow `ARFaceAnchor.BlendShapeLocation`. `applyExpression` matches an
 * existing morph name exactly, then case-insensitively. The set carries no
 * anatomical guarantee; the runtime erases the union, so the validate and apply
 * name lists must both gain any new channel, as subset typing does not prove
 * completeness.
 *
 * Reference: Apple ARKit `ARFaceAnchor.blendShapes`,
 * https://developer.apple.com/documentation/arkit/arfaceanchor/blendshapes
 *
 * @todo Waits for the engine to drive the scalar channels that a model
 *   declares. Then those channels, and a table from sound to their weights,
 *   replace this type.
 */
export type AutoMovieArkitChannel =
  // eyes (14)
  | "eyeBlinkLeft"
  | "eyeLookDownLeft"
  | "eyeLookInLeft"
  | "eyeLookOutLeft"
  | "eyeLookUpLeft"
  | "eyeSquintLeft"
  | "eyeWideLeft"
  | "eyeBlinkRight"
  | "eyeLookDownRight"
  | "eyeLookInRight"
  | "eyeLookOutRight"
  | "eyeLookUpRight"
  | "eyeSquintRight"
  | "eyeWideRight"
  // jaw (4)
  | "jawForward"
  | "jawLeft"
  | "jawRight"
  | "jawOpen"
  // mouth (23)
  | "mouthClose"
  | "mouthFunnel"
  | "mouthPucker"
  | "mouthLeft"
  | "mouthRight"
  | "mouthSmileLeft"
  | "mouthSmileRight"
  | "mouthFrownLeft"
  | "mouthFrownRight"
  | "mouthDimpleLeft"
  | "mouthDimpleRight"
  | "mouthStretchLeft"
  | "mouthStretchRight"
  | "mouthRollLower"
  | "mouthRollUpper"
  | "mouthShrugLower"
  | "mouthShrugUpper"
  | "mouthPressLeft"
  | "mouthPressRight"
  | "mouthLowerDownLeft"
  | "mouthLowerDownRight"
  | "mouthUpperUpLeft"
  | "mouthUpperUpRight"
  // brows (5)
  | "browDownLeft"
  | "browDownRight"
  | "browInnerUp"
  | "browOuterUpLeft"
  | "browOuterUpRight"
  // cheeks (3)
  | "cheekPuff"
  | "cheekSquintLeft"
  | "cheekSquintRight"
  // nose (2)
  | "noseSneerLeft"
  | "noseSneerRight"
  // tongue (1)
  | "tongueOut";
