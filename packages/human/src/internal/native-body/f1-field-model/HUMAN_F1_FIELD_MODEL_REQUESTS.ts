/** The changes this model asks of `AutoMovieHumanF1NativeFieldTypes`, whose owner applies them. */
export const HUMAN_F1_FIELD_MODEL_REQUESTS: readonly string[] = [
  "IFields gains the segment lengths of AutoMovieHumanF1SegmentLengths.IFields (by reference) so the native path moves joint centres and paths.",
  "IFields.leg gains a thigh site (AutoMovieHumanF1NativeSites.REFERENCE.leg.thigh), replacing the root rail's stand-in for the thigh.",
  "IFields.extremities drops finger and toe: each digit follows its hand's or foot's profile at its own root.",
  "ISize splits into the four directional reaches (+u, -u, +v, -v), the limb law's per-direction profile, or states that depth and breadth fix the path's place in its section.",
  "The doc comments of IFields.wall, roots and extremities cite AutoMovieHumanF1NativeSites instead of literal stations.",
];
