import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Auricle of the left ear on the axes of its plate in millimetres: `back` from
 * the tragion across the plate, `up` along its long axis and `out` square to it.
 * Every line round the ear lies on rays from the middle of the concha. A turn
 * counts once round it from the lowest ray, up the back and down the front.
 */
export interface IHumanEar {
  /** Middle of the floor of the concha, without the crus. */
  readonly middle: AutoMovieVector3Tuple;
  /** How far the crus of the helix, a ridge from the front edge to behind the middle, lifts the floor at a place. */
  crus(back: number, up: number): number;
  /** Foot of the wall round the concha, without the crus. */
  foot(turn: number): AutoMovieVector3Tuple;
  /** Upper end of that wall: antihelix, antitragus, tragus and the lower crus. */
  rim(turn: number): AutoMovieVector3Tuple;
  /** Bottom of the furrow between that rim and the helix: scapha and triangular fossa. */
  furrow(turn: number): AutoMovieVector3Tuple;
  /** Share of the way from the bottom of a measured scapha to the crest at which its outer slope starts. */
  readonly scapha?: number;
  /** Outermost line of the auricle, as high as the crest of the helix. */
  edge(turn: number): AutoMovieVector3Tuple;
  /** Authored edge in the plate before making room for the concha and helix. */
  requestedEdge?(turn: number): readonly [number, number];
  /** Place at which the side that looks at the head turns from the plate down the shell of the concha. */
  behind(turn: number): AutoMovieVector3Tuple;
  /** How far the edge grows out of the head, from none to one. */
  rooted(turn: number): number;
  /** Breadth of the plate, by which every way across it, over it and under it is measured. */
  readonly wide: number;
  /** Breadth of the helix, and how far the shell of the concha narrows for its way to the head. */
  readonly helix: number;
  readonly narrow: number;
  /** Head height along the outward axis of the given plate placement. */
  head(back: number, up: number, apply?: IHumanEar["place"]): number;
  /** The point on the person. */
  place(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple;
  /** The same on a plate that keeps the angle of the tragion up to its ends, as a drawing on a flat sheet needs it. */
  flat(point: AutoMovieVector3Tuple): AutoMovieVector3Tuple;
}
