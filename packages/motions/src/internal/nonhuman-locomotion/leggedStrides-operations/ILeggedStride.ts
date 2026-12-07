import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionLegged,
} from "@automovie/interface";

import type { ILeggedTableSlot } from "../leggedTable-operations/ILeggedTableSlot";

/**
 * The strides of a legged plan: each stride's gait and lead, the gait's stride
 * clock it runs on, and each foot's touchdown and duty in it.
 *
 * A stride runs on its gait's own clock (`AutoMovieEngineMotionCycle
 * .fromDistance` over the trajectory's speed profile), from one turn of that clock
 * to the next, so the cadence changes from one stride to the next as the gait
 * does. Touchdowns are turns of the stride's clock from its start: a foot at
 * touchdown `t` lands `t` of a stride in, the reference foot at 1.
 *
 * A change of gait or lead takes effect at a stride's start. Each foot's next
 * touchdown passes from its old place to the new gait's by minimum jerk over
 * the transition's strides. Which of the new touchdown's whole-stride copies it
 * goes to, and how much the last old stride is lengthened or shortened (`σ`,
 * the same for every foot), are chosen so each foot's swing across the change
 * stays between the two gaits' steady swings, or as near them as the patterns
 * allow: a swing is the stride less the duty factor, so a change of the
 * Hildebrand phases and duties bounds the swing that crosses it by the two
 * gaits' own values (Hildebrand 1965, 1977). Swings are timed in seconds, each
 * gait's turns read at its own clock's period at the boundary, since the two
 * gaits' strides differ in length. A cue's change of gait takes
 * effect at the cue's start: the stride whose end lies within half a stride of
 * it ends there instead, which fixes `σ`, and only the copies are chosen. A
 * change of lead alone keeps the stride: it swaps every foot at once, in the
 * suspension the stride boundary falls in.
 */
export interface ILeggedStride<Gait extends string> {
  index: number;
  start: number;
  end: number;
  gait: Gait;
  lead: IAutoMovieMotionLegged.Lead;
  cycle: IAutoMovieMotionCycle.IPlannedDistance;
  /** The clock's turns at the stride's start. */
  base: number;
  /**
   * The clock's turns the stride lasts: 1, or 1 + σ before a change, or what
   * it turned before a pause it halts in.
   */
  span: number;
  slots: ILeggedTableSlot[];
  settled: number;
  speed: number;
  /**
   * Whether the stride starts from a square stand: the plan's start from a
   * stand, or a departure after a pause, where every foot is down.
   */
  departs: boolean;
}
