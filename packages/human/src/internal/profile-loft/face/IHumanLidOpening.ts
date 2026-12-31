import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Opening between the left eye's lids, round the middle of the eyeball. */
export interface IHumanLidOpening {
  readonly eye: AutoMovieVector3Tuple;
  /** Radius of the eyeball at its equator, in millimetres. */
  readonly radius: number;
  /** Axial semi-axis of the eyeball's sclera along the gaze, in millimetres. */
  readonly axial: number;
  /** Front edge of the lids' margin at a share of the way from the inner to the outer corner, from the eye: left, up and forward. */
  margin(share: number, lid: "upper" | "lower"): AutoMovieVector3Tuple;
  /** Back edge of the margin, which lies on the eyeball. */
  inner(share: number, lid: "upper" | "lower"): AutoMovieVector3Tuple;
  /** Forward place of a shell round the eyeball, from the eye. It goes on past the eyeball's sides to both corners. */
  shell(radius: number, left: number, up: number): number;
  /** Forward place of the cornea at `radius` from the eye, or `-Infinity` outside the corneal sphere. */
  cornea(radius: number, left: number, up: number): number;
  /** Distance from the line of sight at which the corneal sphere at that radius ends, so that `cornea` is `-Infinity` from there on. */
  limbus(radius: number): number;
  /** Breadth of the lids' skin from the margin in a direction out of the opening. */
  breadth(left: number, up: number): number;
  /** Share of that breadth at which a place lies: 0 in the opening and 1 where the lids end. */
  readonly beside: {
    (left: number, up: number): number;
    /** Conservative exclusion for a head point outside the overlap. */
    outside?(left: number, up: number, lap: number): boolean;
  };
  /** From this share of the breadth on the lids go under the skin of the head. */
  readonly lap: number;
  /** Inside this smaller share the skin of the head goes under the lids. Between both the two are one skin. */
  readonly under: number;
  /** Way over the eye from the margin of the upper lid to its crease, and how far the skin goes back there. */
  readonly crease: { readonly height: number; readonly depth: number };
  /** Share of the crease's support in the measured breadth and sampling stations. Custom sections supply their own support by default. */
  readonly creaseSupport?: number;
  /** Middle of the opening from the eye, and half its length and its height. */
  readonly middle: readonly [left: number, up: number];
  readonly half: readonly [length: number, height: number];
}
