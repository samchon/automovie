import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a drawn-only rectangular pool water surface at y = 0. */
export function declarePoolWaterPart(input: {
  readonly width?: Measure;
  readonly length?: Measure;
  readonly colors?: Readonly<Partial<Record<"water", string>>>;
} = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 10;
  const length = input.length ?? 25;
  const thickness = 0.002;
  const frame = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  return buildAssembly({
    parts: {
      water: {
        shape: { type: "box", width, height: thickness, depth: length },
        at: [0, -0.001, 0],
        material: "water",
        color: input.colors?.water ?? "#439dc6",
        opacity: 0.75,
        weight: { type: "drawing" },
      },
    },
    sites: {
      water: AutoMovieArchetypeContact.top({
        frame,
        width,
        depth: length,
      }),
    },
    ports: { water: { frame, accepts: "support" } },
  });
}
