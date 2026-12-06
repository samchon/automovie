/**
 * A caller-owned read position in one prepared clip: the keyframe segment its
 * last interior read landed in. A sampler reads it as the hint for the next
 * read and writes back the segment it found, so frame-ordered reads stay
 * constant-time while the sampler itself holds no state.
 */
export interface ISegmentCursor {
  /** Segment index this clip's sampler last wrote, or 0 for a fresh cursor. */
  segment: number;
}
