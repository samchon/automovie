import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/**
 * A template body surface in Human coordinates and its sparse weight rows.
 *
 * Base64 fields store little-endian bytes. The converter records joint names
 * after folding the template's extra joints into the corresponding Human ones.
 */
export interface IHumanBodyWeightSource {
  /** Rest places of the bones that register the template, in metres. */
  landmarks: Partial<Record<AutoMovieHumanoidBone, AutoMovieVector3Tuple>>;
  /** Human bones and helpers indexed by slots. */
  palette: readonly AutoMovieSkinJoint[];
  /** Float32 xyz triples in metres. */
  positions: string;
  /** Uint16 triangle indices. */
  indices: string;
  /** Uint32 offsets into slots and weights, one per vertex and a sentinel. */
  starts: string;
  /** Uint8 palette slots. */
  slots: string;
  /** Float32 weights before normalization or truncation. */
  weights: string;
}
