import type { IStaggerRecoveryState } from "../stagger-recover/IStaggerRecoveryState";

/*
 * One recovery step of a stagger (`staggerRecover`): the weight shifts onto the
 * stance foot over both feet, then the foot swings in its direction's measured
 * step time and lands the sole point it lands on as near the extrapolated
 * centre of mass as its reachable footstep region allows.
 *
 * The region is the stance foot's: within its direction's longest measured
 * recovery step of where the foot stood beside the stance foot at the entry,
 * the stance the measured steps were taken from, so a foot that steps again
 * cannot split the legs further than one step does. A landing on the stance
 * foot's far side, or nearer it than the feet stand side by side, crosses it,
 * in front of it or behind it, at least a sole's length ahead of or behind the
 * stance foot so the two soles do not overlap; of the two, the one nearer its
 * aim. A foot stepping forward strikes with its heel and one stepping backward
 * lands on its forefoot (Grasso, Bianchi and Lacquaniti 1998, J Neurophysiol
 * 80:1868), so the point runs from the heel to the ball with the step's share
 * along the foot.
 *
 * The step is placed in closed form on the pendulum alone; whether the legs
 * hold it is the admission's (`staggerAdmission`), which reads the step but
 * never moves it, so the pendulum's outcome is the whole model's wherever the
 * legs hold the steps.
 */
/**
 * A step's outcome.
 */
export interface IStaggerStepResult {
  /**
   * Whether the body is caught after it; null when the legs admit no landing
   * in its region.
   */
  done: boolean | null;

  /**
   * Whether the landing crosses the stance foot.
   */
  crossing: boolean;

  /**
   * The pendulum's state advanced through the step; the state it started
   * from when the legs admit no landing.
   */
  state: IStaggerRecoveryState;
}
