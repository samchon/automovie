import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/AutoMovieArchetypeEquineExpressionCue";

/*
 * The expression layer's cue admission and the readers its channels share: each
 * cue's eased share, a target's world point and a world point in a sample's
 * model space.
 */
/**
 * A held cue with its channel.
 */
export type EquineExpressionAdmissionHeld = Exclude<AutoMovieArchetypeEquineExpressionCue.Cue, Marked>;

/**
 * A cue that poses nothing and only marks an instant.
 */
type Marked =
  | AutoMovieArchetypeEquineExpressionCue.IVocalize
  | AutoMovieArchetypeEquineExpressionCue.ITwitch;
