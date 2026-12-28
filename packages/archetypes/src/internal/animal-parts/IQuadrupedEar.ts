import type { IStandingBodies } from "../part-templates/IStandingBodies";

/** The left ear of an animal, whose right one mirrors it. */
export interface IQuadrupedEar {
  /** Its root from the poll along the model's axes, metres. */
  readonly root: IStandingBodies.Point;

  /** Degrees from straight up toward the front. */
  readonly lean: IStandingBodies.Measure;

  /** Degrees out to the side, in the plane that the lean has turned. */
  readonly splay: IStandingBodies.Measure;

  /** Its form, along `+Y` from the root; in the color of the coat unless it states one. */
  readonly solid: Pick<IStandingBodies.ISolid, "shape" | "at" | "color">;
}
