import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanLimbTube } from "../limb/IHumanLimbTube";

/** Skin of one person's head without lids, lips and ears, in millimetres: left, up and forward. */
export interface IHumanHead {
  /** Skin by the form alone. `carry` takes its points to the person's own measures. */
  readonly tube: IHumanLimbTube;
  carry(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple;
  /** Landmarks on the person's skin. */
  readonly landmarks: Readonly<Record<keyof typeof HUMAN_HEAD_SITES.landmarks, AutoMovieVector3Tuple>>;
  /** Height of the line between the lips on the midline. */
  readonly stomion: number;
  /** Notch over the tragus of the left ear. */
  readonly tragion: AutoMovieVector3Tuple;
  /** Forward place of the face's skin at a distance left of the midline and a height. */
  front(left: number, height: number): number;
  /** Way ahead in which the face's skin rises by one millimetre square to itself at such a place. */
  steep(left: number, height: number): number;
  /** Left place of the skin beside the head at a height and a distance forward. */
  side(height: number, ahead: number): number;
}
