import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import type { IKeyField } from "./IKeyField";
import { KEYBOARD_BLOCKS } from "./KEYBOARD_BLOCKS";
import { LAPTOP_BUILD } from "./LAPTOP_BUILD";
import { LAPTOP_COLORS } from "./LAPTOP_COLORS";
import { declareLaptop } from "./declareLaptop";
import { drawKeyboardHardware } from "./drawKeyboardHardware";
import { layKeys } from "./layKeys";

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
  const field: IKeyField = layKeys(KEYBOARD_BLOCKS.main);
  const build: AutoMovieArchetypeLaptop.IBuild = {
    ...LAPTOP_BUILD,
    ...params.build,
  };
  return declareLaptop(
    {
      type: "model",
      id: params.id ?? "keyboard",
      location: params.location,
      draw: drawKeyboardHardware(
        "laptop",
        params,
        { width: field.width * build.pitch, depth: field.depth * build.pitch },
        seed,
      ),
    },
    build,
    { ...LAPTOP_COLORS, ...params.colors },
    field,
    params.palmRest,
  );
}
