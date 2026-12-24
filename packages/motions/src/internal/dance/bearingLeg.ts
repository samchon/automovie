/**
 * The angles of a leg that bears on a level floor, its hip from the bends below it.
 *
 * The thigh leans by as much as the knee bends more than the ankle and the ball of the
 * foot take up, whatever the lengths of the thigh and the shank are, and a hip under a
 * leaning trunk bends by that lean as well.
 *
 * @param props The bends in degrees.
 * @returns The leg of a posture.
 * @todo Waits for the engine to fit the joints that a posture leaves out to the contacts
 *   of the limb. Then a posture states the knee alone and this rule goes.
 */
export function bearingLeg(props: bearingLeg.IProps): bearingLeg.ILeg {
  const { knee, ankle, heel = 0, turn = 0, pitch = 0 } = props;
  const lean: number = (knee - ankle - heel) * RADIANS;
  const aside: number = turn * RADIANS;
  return {
    hip: Math.atan2(Math.sin(lean) * Math.cos(aside), Math.cos(lean)) / RADIANS + pitch,
    spread: Math.asin(Math.sin(lean) * Math.sin(aside)) / RADIANS,
    turn,
    knee,
    ankle,
    toes: heel,
  };
}

const RADIANS: number = Math.PI / 180;

/** Companion types of {@link bearingLeg}. */
export namespace bearingLeg {
  export interface IProps {
    /** Degrees the knee bends. */
    readonly knee: number;

    /** Degrees the foot is drawn up at the ankle; negative for a pointed foot. */
    readonly ankle: number;

    /** Degrees the heel is up over the ball of the foot; flat when absent. */
    readonly heel?: number;

    /** Degrees the leg is turned out at the hip, negative for in; straight ahead when absent. */
    readonly turn?: number;

    /** Degrees the trunk leans ahead over the leg; upright when absent. */
    readonly pitch?: number;
  }

  /** The leg of a posture, clinical degrees. */
  export interface ILeg {
    readonly hip: number;
    readonly spread: number;
    readonly turn: number;
    readonly knee: number;
    readonly ankle: number;
    readonly toes: number;
  }
}
