import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * The head behind the ears over its height, in millimetres.
 *
 * The bones turn from the neck into the skull, so the sections of the form lie apart in the face and run together behind it.
 * What shapes the face there would lie as ledges round the back.
 */
export interface IHumanHeadBack {
  /** Height at which the vault begins. */
  readonly up: number;
  /** Way ahead of the middle of the vault. */
  readonly middle: number;
  /** Half the breadth of the head at a height over the tragion. */
  breadth(height: number): number;
  /** Share of that breadth by which it narrows down to the tragion for each millimetre there. */
  readonly lean: number;
  /** How far the skin between the axes of a level section stands out of its ellipse. */
  readonly square: number;
  /** Hollow of the nape: its place on the neck and its height. */
  readonly hollow: { readonly place: number; readonly up: number };
  /** Way ahead of the back at a height between the hollow and the vault. */
  line(height: number): number;
  /** Skin of the person's neck with that hollow. */
  nape(place: number, direction: number): AutoMovieVector3Tuple;
  /** Takes a point of the skin over `up` out of the middle of the vault onto its closed surface. */
  close(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple;
}
