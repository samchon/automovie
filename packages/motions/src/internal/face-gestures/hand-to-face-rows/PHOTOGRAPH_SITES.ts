/**
 * The compact camera's sites a photograph uses: the `grip` handle held across
 * the nose bridge with its `screen` there, the `lens` aimed at the framing
 * target and the `support` end taken by the other hand
 * (`AutoMovieArchetypeCamera.Affordance`).
 */
export const PHOTOGRAPH_SITES = {
  handle: "grip",
  line: "across",
  point: "screen",
  lens: "lens",
  other: "support",
} as const;
