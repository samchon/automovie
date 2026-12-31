import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeHoop } from "../../../primitives/shapes/AutoMovieArchetypeHoop";

/** A whole hoop around the leaf's -Z axis, with its base looking along that axis. */
export function declareHoopWhole(input: AutoMovieArchetypeHoop.IWholeInput): IAutoMoviePartLeaf {
  const from: IAutoMovieModelDeclaration.IExpression<string> =
    input.sides !== undefined ? input.sides.first : 0;
  const to: IAutoMovieModelDeclaration.IExpression<string> =
    input.sides !== undefined ? AutoMovieArchetypeMeasure.sum([input.sides.first, 360]) : 360;
  const shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string> = {
    type: "path",
    closed: true,
    radius: input.tube,
    points: [
      {
        center: { x: 0, y: 0 },
        radii: { x: input.radius, y: input.radius },
        from,
        to,
        ...(input.sides !== undefined ? { segments: input.sides.count } : {}),
      },
    ],
  };
  const base: AutoMovieArchetypeContact.Site["frame"] = {
    type: "turns",
    xyz: [0, 0, 0],
    turns: [{ axis: "x", degrees: -90 }],
  };
  const sites: Record<
    string,
    IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>
  > = {
    rim: AutoMovieArchetypeContact.of({
      frame: base,
      shape: {
        type: "round",
        radius: input.radius,
        thickness: AutoMovieArchetypeMeasure.product([2, input.tube]),
      },
    }),
  };
  if (input.grips !== undefined) {
    const identity: AutoMovieArchetypeContact.Site["frame"] = {
      type: "turns",
      xyz: [0, 0, 0],
      turns: [],
    };
    for (const [name, grip] of Object.entries(input.grips)) {
      const site = AutoMovieArchetypeContact.of({
        frame: identity,
        shape: { type: "grip", length: grip.length, radius: input.tube },
      });
      const projected: IAutoMovieModelDeclaration.IBind<
        IAutoMoviePartLeaf.ISurface,
        string
      > = {
        ...site,
        project: { type: "arc", arc: 0, angle: grip.at },
      };
      sites[name] = projected;
    }
  }
  return AutoMovieArchetypePart.leaf({
    element: { ...input.matter, shape },
    ports: {
      base: { frame: base, accepts: "both" },
    },
    sites,
    ...(input.drawing !== undefined ? { drawing: input.drawing } : {}),
  });
}
