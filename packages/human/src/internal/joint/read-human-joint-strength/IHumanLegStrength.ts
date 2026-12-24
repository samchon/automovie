/** The greatest torque of one motion of the leg as a law of angle and speed. */
export interface IHumanLegStrength {
  /** The law of men of 18 to 25 years. */
  readonly male: IHumanLegStrength.ILaw;

  /** The same of women. */
  readonly female: IHumanLegStrength.ILaw;
}
export namespace IHumanLegStrength {
  /** How the torque falls from its greatest value. */
  export interface ILaw {
    /** Greatest held torque over body weight times height. */
    readonly share: number;

    /** Factor of the angle inside the cosine. */
    readonly width: number;

    /** Angle of the greatest torque, radians. */
    readonly best: number;

    /** Speed at which three quarters of the held torque are left, radians per second. */
    readonly threeQuarters: number;

    /** Speed at which half of it is left, radians per second. */
    readonly half: number;

    /** Growth of the braking torque over the driving one for each radian per second. */
    readonly braking: number;
  }
}
