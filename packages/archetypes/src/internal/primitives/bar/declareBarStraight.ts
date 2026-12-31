import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";

/** A straight round bar with end ports, a middle mount and grips that follow its radius. */
export function declareBarStraight(input: AutoMovieArchetypeBar.IStraightInput): IAutoMoviePartLeaf {
  const half: IAutoMovieModelDeclaration.IExpression<string> =
    AutoMovieArchetypeMeasure.product([0.5, input.length]);
  const sites: Record<
    string,
    IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>
  > = {};
  if (input.grips !== undefined) {
    for (const [name, grip] of Object.entries(input.grips)) {
      sites[name] = AutoMovieArchetypeContact.of({
        frame: {
          type: "facing",
          xyz: [0, grip.at, 0],
          out: [0, 0, 1],
          along: [0, 1, 0],
        },
        shape: { type: "grip", length: grip.length, radius: input.radius },
      });
    }
  }
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: input.by === "top"
        ? {
            type: "turns",
            xyz: [0, input.length, 0],
            turns: [{ axis: "x", degrees: 180 }],
          }
        : { type: "turns", xyz: [0, 0, 0], turns: [] },
      accepts: "both",
    },
    bottom: {
      frame: {
        type: "turns",
        xyz: [0, 0, 0],
        turns: [{ axis: "x", degrees: 180 }],
      },
      accepts: "support",
    },
    top: {
      frame: { type: "turns", xyz: [0, input.length, 0], turns: [] },
      accepts: "support",
    },
    middle: {
      frame: {
        type: "facing",
        xyz: [0, half, 0],
        out: [0, 0, 1],
        along: [0, 1, 0],
      },
      accepts: "support",
    },
  };
  return AutoMovieArchetypePart.leaf({
    element: {
      ...input.matter,
      shape: {
        type: "tube",
        stations: [
          {
            y: 0,
            outer: input.radius,
            ...(input.bore !== undefined ? { inner: input.bore } : {}),
          },
          {
            y: input.length,
            outer: input.radius,
            ...(input.bore !== undefined ? { inner: input.bore } : {}),
          },
        ],
      },
    },
    ports,
    ...(input.grips !== undefined ? { sites } : {}),
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
}
