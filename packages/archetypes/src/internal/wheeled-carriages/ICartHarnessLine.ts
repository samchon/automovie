import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";

/** One strap between a horse in harness and the cart it draws. */
export interface ICartHarnessLine {
  /** The strap's name, unique among the cart's. */
  id: "trace-left" | "trace-right" | "line-left" | "line-right";

  /** The strap's radius, metres. */
  radius: number;

  /**
   * The strap's whole length from its front end, metres. What its places leave
   * of it hangs behind the cart's site. Taut between its ends when absent.
   */
  length?: number;

  /** The horse's sites it runs through, in order from its front end. */
  horse: readonly string[];

  /** The cart's site it runs to. */
  cart: AutoMovieArchetypeCart.Affordance;
}
