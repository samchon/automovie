import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

/** A turned solid from outer stations, with optional bore, arc and grips. */
export function declareTurnedSolid(input: AutoMovieArchetypeTurned.ISolidInput): IAutoMoviePartLeaf {
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "tube",
    stations: input.stations.map(({ y, radius, bore }) => ({
      y,
      outer: radius,
      ...(bore !== undefined ? { inner: bore } : {}),
    })),
    ...(input.arc !== undefined ? { arc: input.arc } : {}),
  };
  const first: AutoMovieArchetypeTurned.IStation = input.stations[0]!;
  const last: AutoMovieArchetypeTurned.IStation = input.stations[input.stations.length - 1]!;
  const mount: AutoMovieArchetypeTurned.IStation = input.by === "top" ? last : first;
  const ports: Readonly<Record<string, IAutoMoviePartLeaf.IPort>> = {
    base: {
      frame: {
        type: "turns",
        xyz: [0, mount.y, 0],
        turns: input.by === "top" ? [{ axis: "x", degrees: 180 }] : [],
      },
      accepts: "both",
    },
    bottom: {
      frame: {
        type: "turns",
        xyz: [0, first.y, 0],
        turns: [{ axis: "x", degrees: 180 }],
      },
      accepts: "support",
    },
    top: {
      frame: { type: "turns", xyz: [0, last.y, 0], turns: [] },
      accepts: "support",
    },
  };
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
        shape: { type: "grip", length: grip.length, radius: grip.radius },
      });
    }
  }
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports,
    ...(input.grips !== undefined ? { sites } : {}),
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
}
