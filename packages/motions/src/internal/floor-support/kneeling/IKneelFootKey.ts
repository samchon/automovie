import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * The key states of a kneel, solved from the body: standing, the kneeling leg
 * stepped back, on one knee, on both knees and sitting back on the heels.
 *
 * Every place follows from the leg's two lengths and the knee's radius over the
 * floor. On one knee the kneeling knee touches the floor straight under its hip
 * joint with the thigh upright, and the front foot stays planted with its shank
 * upright, so the hips stand behind the front ankle by what the thigh's length
 * leaves after the height difference. A kneeling foot is tucked: it stands on
 * its toes straight behind its knee, heading the way the body faces so the leg
 * stays in one plane, as far back as puts the ankle a shank from the knee and
 * as steeply as puts the ankle at its dorsiflexion range. Where that pitch is
 * more than the toes extend, the toes hold their range and the foot's toe joint
 * rises by what keeps the toes' tip on the floor. Sitting back, each thigh
 * turns back about its knee until the knee flexes `SIT` degrees, the
 * high-flexion band measured in kneeling (141.6 degrees, Acker et al. 2011, J
 * Arthroplasty 26:319; up to 157 +- 6 in deep postures, Hemmerich et al. 2006,
 * J Orthop Res 24:770).
 */
/**
 * A foot's place on the floor.
 */
export interface IKneelFootKey {
  /**
   * The toes' joint, world metres.
   */
  at: IAutoMovieVector3;

  /**
   * Degrees about +Y.
   */
  heading: number;

  /**
   * Degrees; negative with the heel up.
   */
  pitch: number;

  /**
   * The toes' extension, degrees.
   */
  toes: number;

  /**
   * Whether the foot bears on the floor.
   */
  planted: boolean;
}
