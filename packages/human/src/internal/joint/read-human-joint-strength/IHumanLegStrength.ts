/** The greatest torque of one motion of the leg as a law of angle and speed. */
export interface IHumanLegStrength {
  /** The laws of men. */
  readonly male: IHumanLegStrength.IAges;

  /** The laws of women. */
  readonly female: IHumanLegStrength.IAges;
}
export namespace IHumanLegStrength {
  /** One law for each age group that was measured. */
  export interface IAges {
    /** People of 18 to 25 years. */
    readonly from18to25: ILaw;

    /** People of 55 to 65 years. */
    readonly from55to65: ILaw;

    /** People of more than 65 years. */
    readonly over65: ILaw;
  }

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
