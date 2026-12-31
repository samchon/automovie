import type { ISeparation } from "../shape-separation/ISeparation";
import type { ISeparationGap } from "../shape-separation/ISeparationGap";
import type { ISeparationWorkspace } from "../shape-separation/ISeparationWorkspace";
import type { ISurfaceGap } from "./ISurfaceGap";
import type { ISurfaceGapTriangle } from "./ISurfaceGapTriangle";

/** Buffers that readings of gaps share one after another. */
export interface ISurfaceGapWorkspace {
  readonly separation: ISeparationWorkspace;
  /** Triangles as convex solids: one of A, then all of one leaf of B. */
  readonly triangles: readonly ISurfaceGapTriangle[];
  /** Low components of the two link plus mesh translations, shared with the leaf triangles. */
  readonly translationErrors: readonly [Float64Array, Float64Array];
  /** Place and unit quaternion of A, then those of B. */
  readonly placed: Float64Array;
  /** The rotation by rows and the translation that carry B's frame into A's. */
  readonly relative: Float64Array;
  /** Height at which the walls of a ground end for this question, for each side. */
  readonly floors: [number, number];
  /** What a walk through both trees does with each pair of parts. */
  mode: "nearest" | "gather" | "exits" | "advance";
  /** The walk leaves out what is not nearer than this. */
  limit: number;
  /** Exact winning gap when its two binary64 bounds differ. */
  exact?: ISeparationGap | undefined;
  /** Packed face of the winning sphere against a triangle mesh. */
  nearestFace?: number;
  /** A search for the nearest pair ends once it has one that is this near. */
  enough: number;
  /** Unit direction in the common frame along which A advances. */
  readonly course: Float64Array;
  /** Metres that the pairs keep while A advances. */
  clear: number;
  /** Metres that A may advance as far as the pairs read by now tell, and by which that may be too short. */
  ahead: number;
  still: number;
  /** Places as `placed` holds them, with A on its way. */
  readonly carried: Float64Array;
  /** The pair of parts that was read last. */
  readonly trial: ISeparation;
  /** The nearest pair, and then the middle of all that are as near. */
  readonly best: ISeparation;
  /** Penetration result kept private until the strict cutoff admits it. */
  readonly staged: ISurfaceGap;
  /** Sum of the weighted places on A, then the weight. */
  readonly sum: Float64Array;
  /** Dimension of what is shared at those places. */
  dimension: number;
  /** Single places that were counted, three numbers each. */
  readonly spots: number[];
  /** Whether as near a place, or as short a way out, has another normal, as far as the last reading looked. */
  several: boolean;
  /** Ways in which A may leave B, four numbers each: the metres after which it is out, then the unit direction. */
  readonly exits: number[];
  readonly point: Float64Array;
  readonly way: Float64Array;
  /** The shift of A that is known to part them, the one that is tried, and the least of all. */
  readonly shifts: readonly [Float64Array, Float64Array, Float64Array];
  /** Planes that hold a shift back, four numbers each: the normal, and how far the shift may go along it. */
  readonly planes: Float64Array;
  /** Place of A as it was asked. */
  readonly asked: Float64Array;
}
