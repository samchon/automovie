/**
 * What a car's body has behind its front seats. Its parts, its sizes, their limits and
 * its catches follow from this alone, whatever the car is called.
 */
export type ICarBody = ICarBody.IBoot | ICarBody.IRoom | ICarBody.IBed;
export namespace ICarBody {
  /** What every body states. */
  export interface IBase {
    /** Rows of seats. A second row has a pair of side doors of its own. */
    rows: 1 | 2;
  }

  /**
   * A boot open to the cabin: under a `lid` level with the windows' lower edge, or up
   * to the roof behind a `hatch` that hangs from it.
   */
  export interface IBoot extends IBase {
    rear: "lid" | "hatch";
  }

  /** A load room under the roof, behind a partition, with two doors at its rear. */
  export interface IRoom extends IBase {
    rear: "room";

    /** Whether it also has a sliding door on the kerb side. */
    slidingDoor: boolean;
  }

  /** An open bed behind the cab's back, with a gate at its rear. */
  export interface IBed extends IBase {
    rear: "bed";
  }
}
