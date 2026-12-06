import type { IRunStanceBob as IStanceBob } from "./IRunStanceBob";

/*
 * The stance of a gait with a flight, as the spring-mass model of running has
 * it (Blickhan 1989, J Biomech 22:1217; McMahon and Cheng 1990, J Biomech 23
 * Suppl 1:65): the leg lands nearly straight, compresses to mid-stance, where
 * the centre of mass is lowest, and extends again to leave as it landed, the
 * leg's length from the hip to the contact the same at both ends. The knee is
 * flexed about 20 degrees at contact and at toe-off and about 45 at mid-stance
 * (Novacheck 1998, Gait Posture 7:77; the values provisional inside the
 * reported curves).
 *
 * In a cruising step the pelvis then stands, at contact, at the height where
 * the hip reaches the foot with the contact knee, the foot struck on its heel
 * or, with its heel held up, on its ball, and at mid-stance at the height where
 * it stands over the middle of the contact with the mid-stance knee, the heel
 * risen as far as the ankle's dorsal room asks (`walkLeg.heelRise`); the
 * pelvis's oscillation, lowest at mid-stance and one period long, runs through
 * both. The foot leaves at the pitch about its ball that sets the ankle at the
 * contact knee's reach from the hip at that height, no steeper than a walk's
 * push and no shallower than its held heel.
 */

/**
 * A cruising stance's oscillation and push.
 */
export interface IRunStanceStance {
  /**
   * The pelvis's oscillation about standing, hip heights: its mean and its
   * amplitude, lowest at mid-stance.
   */
  bob: IStanceBob;

  /**
   * The toe-off pitch, degrees toes-down.
   */
  push: number;
}
