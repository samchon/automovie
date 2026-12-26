import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCart } from "../../models/vehicles/land/AutoMovieArchetypeCart";
import type { AutoMovieArchetypeRickshaw } from "../../models/vehicles/land/AutoMovieArchetypeRickshaw";
import type { ICartBody } from "./ICartBody";
import { declareCart } from "./declareCart";
import { declareCartBench } from "./declareCartBench";
import { declareCartHandShafts } from "./declareCartHandShafts";
import { designCart } from "./designCart";
import { measureCartTerms } from "./measureCartTerms";
import { rollCartOnOneAxle } from "./rollCartOnOneAxle";

/**
 * Pedestrian-drawn rickshaw: a seat with a back over the axle, a floor for the feet
 * ahead of it and two shafts to the runner's hands.
 */
export function createRickshawArchetype(
  params: Omit<AutoMovieArchetypeCart.IParams, "kind">,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRickshaw.Affordance,
  AutoMovieArchetypeCart.Dimension
> {
  const body: ICartBody = declareCartBench({
    axle: "axle",
    half: { seatWidth: 0.5 },
    cushion: { seatWidth: 0.5 },
    front: { seatAhead: 1, footRoom: 1 },
    dash: false,
    back: true,
    hood: params.hood,
  });
  return declareCart(
    designCart(
      "rickshaw",
      rollCartOnOneAxle(
        body,
        // The length runs from the wheels' rear to the shafts' tips.
        [declareCartHandShafts(body, measureCartTerms({ length: 1, wheelDiameter: -0.5 }))],
        // The width runs over the tyres.
        { width: 1, wheelWidth: -1 },
        params.spokes ?? 12,
      ),
      params,
    ),
    params,
    seed,
  );
}
