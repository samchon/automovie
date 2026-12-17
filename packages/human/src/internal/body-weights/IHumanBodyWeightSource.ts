import type {
  AutoMovieHumanoidBone,
  AutoMovieQuaternionTuple,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

/**
 * A template body surface in Human coordinates and its sparse weight rows.
 *
 * Base64 fields store little-endian bytes. The rows name the template's own
 * joints, and `decodeHumanBodyWeightSource` folds them into the Human ones
 * that carry them.
 */
export interface IHumanBodyWeightSource {
  /** Rest places of the bones that register the template, in metres. */
  landmarks: Partial<Record<AutoMovieHumanoidBone, AutoMovieVector3Tuple>>;
  /** Human bones and helpers that carry a joint of the template, each once. */
  palette: readonly AutoMovieSkinJoint[];
  /** The template's joints indexed by `slots`, parents first. */
  joints: readonly IHumanBodyWeightSource.IJoint[];
  /** Float32 xyz triples in metres. */
  positions: string;
  /** Uint16 triangle indices. */
  indices: string;
  /** Uint32 offsets into slots and weights, one per vertex and a sentinel. */
  starts: string;
  /** Uint8 indices into `joints`. */
  slots: string;
  /** Float32 weights before normalization or truncation. */
  weights: string;
}
export namespace IHumanBodyWeightSource {
  export interface IJoint {
    /** The Human bone or helper that carries the joint. */
    carrier: AutoMovieSkinJoint;

    /** The parent's index, or -1. */
    parent: number;

    /** Bind place, in metres. */
    position: AutoMovieVector3Tuple;

    /** Bind rotation to the world. */
    rotation: AutoMovieQuaternionTuple;
  }
}
