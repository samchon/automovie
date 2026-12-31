import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

/** Declare a training pell standing on braced feet or let into the ground. */
export function declarePellPart(input: {
  readonly footing?: "stand" | "ground";
  readonly height?: Measure;
  readonly diameter?: Measure;
  readonly braceHeight?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"wood", string>>>;
} = {}): IAutoMoviePartAssembly {
  const footing = input.footing ?? "stand";
  const height = input.height ?? 1.83;
  const diameter = input.diameter ?? 0.2;
  const brace = input.braceHeight ?? 0.6;
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const ground = footing === "ground";
  const base = ground ? AutoMovieArchetypeMeasure.product([-1, 0.6]) : 0;
  const color = input.colors?.wood ?? "#8a6a44";
  const postLength = ground ? AutoMovieArchetypeMeasure.sum([height, 0.6]) : height;
  const parts: Record<string, Part> = {
    post: {
      shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: postLength, outer: radius }] },
      at: [0, base, 0],
      material: "wood", color, weight: { type: "allocated" },
    },
  };
  if (!ground) {
    for (const [name, x, z] of [["footA", 1, 0], ["footB", -1, 0], ["footC", 0, 1], ["footD", 0, -1]] as const) {
      parts[name] = {
        shape: { type: "box", width: 0.09, height: 0.045, depth: 0.45 },
        at: [x * 0.225, 0.0225, z * 0.225],
        frame: AutoMovieArchetypeLocalFrame.turns([x * 0.225, 0.0225, z * 0.225], [{ axis: "y", degrees: z === 0 ? 0 : 90 }]),
        material: "wood", color, weight: { type: "allocated" },
      };
      parts[`brace${name.slice(4)}`] = {
        shape: { type: "box", width: 0.045, height: brace, depth: 0.045 },
        at: [x * 0.225, AutoMovieArchetypeMeasure.product([0.5, brace]), z * 0.225],
        material: "wood", color, weight: { type: "allocated" },
      };
    }
  }
  const topY = height;
  return buildAssembly({
    parts,
    sites: {
      target: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, height]), radius], [0, 0, 1], [0, 1, 0]),
      }),
      top: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([0, topY, 0], []),
      }),
    },
    totalKg: input.kg ?? 43,
  });
}
