import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeEquine } from "../../animals/equine/AutoMovieArchetypeEquine";

/** The equid a piece of tack is fitted to, metres in the model's axes. */
export interface IEquineTackProps {
  /** The equid's decided dimensions. */
  d: Readonly<Record<AutoMovieArchetypeEquine.Dimension, number>>;

  /** The equid's proportions. */
  body: Readonly<AutoMovieArchetypeQuadrupedBody.IBody>;

  /** Height of the back. */
  back: number;

  /** Half the barrel's width at its widest. */
  side: number;

  /** Height of the barrel's axis. */
  axis: number;

  /** How far the shoulder joints stand ahead of the trunk's middle. */
  shoulder: number;

  /** How far the saddle's middle stands ahead of the trunk's middle. */
  saddle: number;
}
