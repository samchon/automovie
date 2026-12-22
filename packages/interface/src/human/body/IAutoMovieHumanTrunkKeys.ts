/**
 * The trunk's landmark stations and the half widths taken at them, in
 * calibration millimetres.
 */
export namespace IAutoMovieHumanTrunkKeys {
  /** What the trunk's section measures are placed from. */
  export interface IInputs {
    /** Stature. */
    stature: number;

    /** Heights over the floor. */
    stations: IStations;

    /** Half breadths of the trunk without the arms. */
    widths: Record<"buttock" | "highHip" | "waist" | "fold" | "bust", number>;

    /** Half breadth between the shoulder points. */
    shoulder: number;
  }

  /** The measured landmark heights. */
  export interface IStations {
    /** Crotch height. */
    crotch: number;

    /** Buttock point height, the hip tape's station. */
    buttock: number;

    /** Natural waist height. */
    waist: number;

    /** Bust point height, the chest tape's station. */
    bust: number;

    /** Axilla height. */
    axilla: number;

    /** Shoulder point height. */
    shoulder: number;

    /** Back neck point height. */
    cervicale: number;
  }

  /** The heights of the stations between the buttock and the axilla. */
  export type Heights = Record<"fold" | "bust" | "waist" | "highHip", number>;
}
