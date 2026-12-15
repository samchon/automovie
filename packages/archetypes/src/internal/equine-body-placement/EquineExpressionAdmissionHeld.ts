import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/equine/AutoMovieArchetypeEquineExpressionCue";
import type { EquineExpressionAdmissionMarked } from "./EquineExpressionAdmissionMarked";

/*
 * The expression layer's cue admission and the readers its channels share: each
 * cue's eased share, a target's world point and a world point in a sample's
 * model space.
 */
/**
 * A held cue with its channel.
 */
export type EquineExpressionAdmissionHeld = Exclude<
  AutoMovieArchetypeEquineExpressionCue.Cue,
  EquineExpressionAdmissionMarked
>;
