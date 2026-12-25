import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/**
 * A measure of a carrier as a sum of its dimensions, each times its factor. The place
 * of an edge and the row that keeps two edges apart are read from one such sum.
 */
export interface ICartTerms
  extends Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>> {}
