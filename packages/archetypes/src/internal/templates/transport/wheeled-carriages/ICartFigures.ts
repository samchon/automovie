import type { AutoMovieArchetypeCart } from "../support/AutoMovieArchetypeCart";

/** One read model's or option's figures by dimension, each in its dimension's unit. */
export interface ICartFigures
  extends Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>> {}
