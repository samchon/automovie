import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeLaptop } from "../../models/props/instrument/AutoMovieArchetypeLaptop";
import { declareLaptop } from "./declareLaptop";
import { drawKeyboardHardware } from "./drawKeyboardHardware";

/**
 * A laptop standing open, whose lid turns on the deck's rear edge until it lies
 * on the keys.
 */
export function createLaptopArchetype(
  params: AutoMovieArchetypeLaptop.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLaptop.Affordance,
  AutoMovieArchetypeLaptop.Dimension
> {
  const header = {
    type: "model",
    id: params.id ?? "keyboard",
    location: params.location,
    draw: drawKeyboardHardware("laptop", params, seed),
  } as const;
  return {
    ...declareLaptop(header),
    joints: [
      {
        id: "hinge",
        kind: "hinge",
        at: {
          part: "base",
          align: { y: "max", z: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: { dimension: "opening" },
        carries: ["lid"],
      },
    ],
  };
}
