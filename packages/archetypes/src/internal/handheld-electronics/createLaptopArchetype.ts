import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import { LAPTOP_BUILD } from "./LAPTOP_BUILD";
import { declareLaptop } from "./declareLaptop";
import { drawKeyboardHardware } from "./drawKeyboardHardware";
import { LAPTOP_COLORS } from "./LAPTOP_COLORS";

/**
 * A shut laptop, whose lid turns up on the deck's rear edge. A palm rest strip in
 * front of the keys carries the trackpad and the left palm rest.
 */
export function createLaptopArchetype(
  params: AutoMovieArchetypeLaptop.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLaptop.Affordance,
  AutoMovieArchetypeLaptop.Dimension
> {
  return declareLaptop(
    {
      type: "model",
      id: params.id ?? "keyboard",
      location: params.location,
      draw: drawKeyboardHardware("laptop", params, seed),
    },
    { ...LAPTOP_BUILD, ...params.build },
    { ...LAPTOP_COLORS, ...params.colors },
    params.palmRest,
  );
}
