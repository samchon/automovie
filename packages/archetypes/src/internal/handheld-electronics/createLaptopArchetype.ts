import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import { KEYBOARD_HARDWARE_LID } from "./KEYBOARD_HARDWARE_LID";
import { declareLaptop } from "./declareLaptop";
import { drawKeyboardHardware } from "./drawKeyboardHardware";

/**
 * A laptop standing open, whose lid turns on the deck's rear edge until it lies
 * on the keys.
 */
export function createLaptopArchetype(
  params: AutoMovieArchetypeLaptop.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLaptop.Affordance,
  AutoMovieArchetypeLaptop.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawKeyboardHardware("laptop", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeLaptop.Affordance,
    AutoMovieArchetypeLaptop.Dimension
  >({
    ...declareLaptop(dimensions.value, params.id),
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: {
          part: "base",
          align: { y: "max", z: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: KEYBOARD_HARDWARE_LID,
        carries: ["lid"],
      },
    ],
  });
}
