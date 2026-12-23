import type { ICarriage } from "./ICarriage";
import type { IRhythm } from "./IRhythm";

/** Angles that come and go so many times, or so many times a minute for as long as they last. */
export interface IPacedSwing extends Pick<ICarriage.ISwing, "angles"> {
  /** The number or the rate of the swings, and whether each also passes to the other side. */
  readonly repeat: ICarriage.ISwing["repeat"] | IRhythm;
}
