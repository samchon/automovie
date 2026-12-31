import type { IStandingBodies } from "./IStandingBodies";

/** A level bar, rail or wire between two supports whose middle a load brings away. */
export interface ISaggingSpan {
  /** What it is called; its middle goes along the control `<name>Sag`. */
  readonly name: string;

  /** The body that bears both of its ends. */
  readonly on: string;

  /** Its middle at rest, on its axis. */
  readonly middle: IStandingBodies.Point;

  /** The axis of the model that it runs along. */
  readonly along: "x" | "z";

  /** From support to support, metres. */
  readonly length: IStandingBodies.Measure;

  /** How far it runs on beyond each support, metres, where it never bends; nothing when absent. */
  readonly overhang?: IStandingBodies.Measure;

  /** How far the middle goes at most, metres; a rigid one when absent. */
  readonly sag?: IStandingBodies.Measure;

  /** The way that its middle goes, square to `along`; down when absent. */
  readonly toward?: ISaggingSpan.Way;

  /** Whether it has no stiffness and runs straight from each support to the load. */
  readonly wire?: boolean;

  /** A length of it from its origin along its own `+Y`. */
  readonly rod: (
    length: IStandingBodies.Measure,
  ) => Omit<IStandingBodies.IWeighed, "at" | "turn">;

  /** Surface of a rigid one in high detail, in the frame of its rod. */
  readonly drawing?: IStandingBodies.ISolid["drawing"];

  /** Its sites, which go along with the middle. */
  readonly sites: Readonly<Record<string, IStandingBodies.ISite>>;
}

export namespace ISaggingSpan {
  /** A way along an axis of the model. */
  export type Way = "+x" | "-x" | "+y" | "-y" | "+z" | "-z";
}
