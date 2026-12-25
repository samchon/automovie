import { authoredLimit } from "../authored-measures/authoredLimit";

/** What every wall control's author states: how its face and plate are built. */
export const SWITCH_LIMITS = {
  faceDepth: authoredLimit<never>("m", "The face stands off its plate."),
  plateDepth: authoredLimit<never>("m", "The plate stands off the wall."),
  margin: authoredLimit<never>("m", "The plate frames the face."),
  mass: authoredLimit<never>("kg", "The control has a weight."),
} as const;
