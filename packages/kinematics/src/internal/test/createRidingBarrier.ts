import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieStaging } from "@automovie/interface";

/**
 * A `sledge` slides 2 m along X in 2 s and bears a `barrier`, and a `cart` stands alone.
 *
 * The bases hold every joint at 0 degrees. At 1 s a wish lifts the barrier to 30 degrees, and
 * another one steers the cart to 20 degrees. `demand` makes a demand of the one of the cart.
 */
export function createRidingBarrier({ demand = false }: { readonly demand?: boolean } = {}): IAutoMovieStaging {
  return testInputs.createRidingBarrier({ demand });
}
