import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { M } from "./M";
import { port } from "./port";

/**
 * Rest two round edges on the same plane. The first edge touches at the origin.
 * Each station measures metres along the axis from the first edge's centre.
 */
export function lyingAxis(
  first: M,
  second: M,
  apart: M,
  stations: Readonly<Record<string, M>>,
): IAutoMoviePartAssembly {
  const rest = AutoMovieArchetypePart.frame({
    base: port([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    rim: {
      accepts: "support",
      frame: {
        type: "turns",
        xyz: [0, 0, 0],
        turns: [{
          axis: "x",
          until: {
            point: [0, AutoMovieArchetypeMeasure.difference(first, second), apart],
            plane: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
          },
        }],
      },
    },
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    origin: port([0, 0, 0], [0, 1, 0], [1, 0, 0], "base"),
  };
  const exposed: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("rest", "base"),
  };
  for (const [name, along] of Object.entries(stations)) {
    ports[name] = {
      accepts: "support",
      frame: { type: "turns", xyz: [0, first, along], turns: [{ axis: "x", degrees: 90 }] },
    };
    exposed[name] = AutoMovieArchetypePart.ref("axis", name);
  }
  return AutoMovieArchetypePart.assemble({
    base: "rest",
    uses: {
      rest: AutoMovieArchetypePart.use(rest),
      axis: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(ports)),
    },
    joins: {
      axis: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rest", "rim"),
        AutoMovieArchetypePart.ref("axis", "origin"),
      ),
    },
    ports: exposed,
  });
}
