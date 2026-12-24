import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";

/** What the draw of a device reads from its parameters. */
export interface IHandheldDeviceInputs
  extends Readonly<Partial<Record<AutoMovieArchetypeDevice.Dimension, number>>> {
  /** Whose sizes these are; a maker's when absent. */
  readonly sizes?: "published" | "specimen";

  /** The maker's model. */
  readonly model?: AutoMovieArchetypeDevice.Model;
}
