import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a level freshwater-ice slab with its top at y = 0. */
export function declareIcePatchPart(input: {
  readonly width?: Measure;
  readonly length?: Measure;
  readonly thickness?: Measure;
  readonly massKg?: Measure;
  readonly colors?: Readonly<Partial<Record<"ice", string>>>;
} = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 2;
  const length = input.length ?? 4;
  const thickness = input.thickness ?? 0.05;
  return buildAssembly({
    parts: {
      ice: {
        shape: { type: "box", width, height: thickness, depth: length },
        at: [0, AutoMovieArchetypeMeasure.product([-0.5, thickness]), 0],
        material: "ice",
        color: input.colors?.ice ?? "#bcdcf2",
        weight: input.massKg === undefined
          ? { type: "density", kgPerM3: 917 }
          : { type: "allocated" },
      },
    },
    ...(input.massKg === undefined ? {} : { totalKg: input.massKg }),
    sites: {
      top: AutoMovieArchetypeContact.top({
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
        width,
        depth: length,
      }),
    },
  });
}
