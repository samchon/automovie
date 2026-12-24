import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import { LAPTOP_BUILD } from "./LAPTOP_BUILD";
import { declareLaptop } from "./declareLaptop";
import { drawKeyboardHardware } from "./drawKeyboardHardware";

/**
 * A laptop standing open, whose lid turns on the deck's rear edge until it lies
 * on the keys. A palm rest strip in front of the keys carries the trackpad and
 * the left palm rest.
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
    params.palmRest,
  );
}
