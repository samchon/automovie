import type { IClipFrame } from "./IClipFrame";
import type { IClipWay } from "./IClipWay";
import type { ISourceRates } from "./ISourceRates";

/** One end of the rig that goes the way of a recorded one. */
export interface IClipEnd extends Pick<IClipWay, "end" | "frame" | "from"> {
  /** Its place at a reading of the recording, in the axes of the link from which it is seen. */
  readonly place: (frame: IClipFrame) => Float64Array;

  /** Bound that place between two samples. Only its rates are read, because the first joint may lie anywhere. */
  readonly rate: (source: ISourceRates) => Float64Array;
}
