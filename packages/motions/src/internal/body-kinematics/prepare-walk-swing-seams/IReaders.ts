import type { IFoot } from "./IFoot";

/**
 * A foot as the plant fitter holds it and as its goal alone has it, at a
 * second.
 */
export interface IReaders {
  planted: (t: number) => IFoot;
  flying: (t: number) => IFoot;
}
