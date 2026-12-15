import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieResolveCenterOfMass } from "../../../../pose/IAutoMovieResolveCenterOfMass";
import type { IAutoMovieMotionHumanBody } from "../../body/IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanPosture } from "../../posture/IAutoMovieMotionHumanPosture";

/** The contracts of a landing on a gymnastics mat. */
export namespace IAutoMovieMotionHumanGymnasticsMat {
  /**
   * The posture after a touchdown on the back.
   * The body, its mass model, the touchdown posture written
   * by joints with no roll, the centre's velocity at the touchdown, m/s, and
   * the surface's height, world metres.
   */
  export interface ILieProps {
    /** Borrowed body used to settle onto the mat. */
    body: IAutoMovieMotionHumanBody;
    /** Mass and flight model supplying centre-of-mass geometry. */
    model: IAutoMovieResolveCenterOfMass.IModel;
    /** Posture at the beginning of settling. */
    from: IAutoMovieMotionHumanPosture;
    /** Initial centre-of-mass velocity in world metres per second. */
    velocity: IAutoMovieVector3;
    /** Mat contact-plane height on world +Y, metres. */
    height: number;
  }
}
