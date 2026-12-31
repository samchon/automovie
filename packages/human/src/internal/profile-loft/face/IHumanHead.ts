import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";
import type { IHumanLimbTube } from "../limb/IHumanLimbTube";
import type { IHumanNose } from "./IHumanNose";
import type { borderHumanJaw } from "./borderHumanJaw";

/** Skin of one person's head without the nose, lids, lips and ears, in millimetres: left, up and forward. */
export interface IHumanHead {
  /** Fraction of the standard fitting tolerance used by this head and its openings. */
  readonly precision?: number;
  /** False when the fitted field was refused. The unmeasured form is still drawable. */
  readonly mapped?: boolean;
  /** Skin by the form alone. `carry` takes its points to the person's own measures. */
  readonly tube: IHumanLimbTube;
  /** Stations of the throat and jaw folds on this form, by bearing. */
  readonly jaw: typeof borderHumanJaw;
  carry(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple;
  /** Skin of the person at a place and a direction of the form. Under the jaw it is that of the neck, which `carry` alone would move. An optional section is the point sampled by `tube.at` at these coordinates. */
  at(place: number, direction: number, section?: AutoMovieVector3Tuple): AutoMovieVector3Tuple;
  /** Skin landmarks and the virtual intersection of the neck and submental tangents (`cervical`). */
  readonly landmarks: Readonly<Record<keyof typeof HUMAN_HEAD_SITES.landmarks | "pronasale" | "alare", AutoMovieVector3Tuple>>;
  /** Frame of the nose, which is a part of its own. */
  readonly nose: IHumanNose;
  /** Height of the line between the lips on the midline. */
  readonly stomion: number;
  /** Notch over the tragus of the left ear. */
  readonly tragion: AutoMovieVector3Tuple;
  /** Forward place of the skin of the face without the nose at a distance left of the midline and a height. */
  front(left: number, height: number): number;
  /** Way ahead in which the face's skin rises by one millimetre square to itself at such a place. */
  steep(left: number, height: number): number;
  /** Optional direct slope factor when the caller already holds `(place, direction, point)` on `at`. */
  steepAt?(place: number, direction: number, point: AutoMovieVector3Tuple): number;
  /** Left place of the skin beside the head at a height and a distance forward. */
  side(height: number, ahead: number): number;
}
