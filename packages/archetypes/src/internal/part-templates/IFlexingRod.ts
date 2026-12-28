import type { IStandingBodies } from "./IStandingBodies";

/** A round rod along `+Y` that bends in one plane, in metres and degrees. */
export interface IFlexingRod {
  /** What its hinges are named after: `<name>1` is the lowest. */
  readonly name: string;

  /** The body that holds its highest link. */
  readonly on: string;

  /** Heights of the lower and the upper end of what bends. */
  readonly foot: IStandingBodies.Measure;
  readonly top: IStandingBodies.Measure;

  /** Height that the highest link reaches; `top` when absent. */
  readonly end?: IStandingBodies.Measure;

  /** How many links of one length bend, 1 or more. */
  readonly links: number;

  /**
   * How far its direction may turn between its ends, degrees. A rod bent evenly by `turn`
   * reaches from end to end as far as an arc of that angle does.
   */
  readonly turn: IStandingBodies.Measure;

  readonly radius: IStandingBodies.Measure;

  /** What it is made of. */
  readonly matter: Omit<IStandingBodies.IWeighed, "shape" | "at" | "turn">;
}
