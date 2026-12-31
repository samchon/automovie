/** What a car's body has behind its front seats. */
export type ICarBody = ICarBody.IBoot | ICarBody.IRoom | ICarBody.IBed;

export namespace ICarBody {
  export interface IBase {
    readonly rows: 1 | 2;
  }
  export interface IBoot extends IBase {
    readonly rear: "lid" | "hatch";
  }
  export interface IRoom extends IBase {
    readonly rear: "room";
    readonly slidingDoor: boolean;
  }
  export interface IBed extends IBase {
    readonly rear: "bed";
  }
}
