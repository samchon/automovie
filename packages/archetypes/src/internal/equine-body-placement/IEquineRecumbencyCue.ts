import type { AutoMovieArchetypeEquineExpressionCue } from "../../animals/equine/AutoMovieArchetypeEquineExpressionCue";

/*
 * Lateral recumbency with the limbs extended, as a mare lies during the
 * expulsion of a foal (MSD Veterinary Manual, parturition in horses), and the
 * rise from it.
 *
 * The lying pose is the halted body itself turned a quarter about its long axis
 * through its trunk's centre onto the given side, every joint kept as it stood
 * so all four limbs lie extended, and set down so its lowest part rests on the
 * floor. The horse goes down into it over the authored seconds by blending its
 * halted pose into the lying one on a minimum-jerk share, held on the floor by
 * its lowest part (`prepareEquineBlend`), holds still, and rises back by the reverse
 * blend. The lower limbs, which stand out a little from the barrel's side, bear
 * with the flank.
 */
/** When and onto which side the horse lies. */
export interface IEquineRecumbencyCue {
  /** Film second it starts going down, halted. */
  from: number;

  /** The side it lies on. */
  side: AutoMovieArchetypeEquineExpressionCue.Side;

  /** Seconds to go down and, again, to rise. */
  down: number;

  /** Seconds it lies still. */
  hold: number;
}
