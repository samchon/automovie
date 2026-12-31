import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a belt loop or back sleeve for carrying a baton or weapon. */
export function declareWeaponLoopPart(input: {
  readonly kind?: "belt" | "back";
  readonly section?: "round" | "square";
  readonly aperture?: Measure;
  readonly length?: Measure;
  readonly wall?: Measure;
  readonly strap?: Measure;
  readonly strapWidth?: Measure;
  readonly kg?: Measure;
  readonly color?: string;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "belt";
  const defaults = kind === "back"
    ? { aperture: 0.08, length: 0.3, wall: 0.008, strap: 0.2, strapWidth: 0.04, mass: 0.35 }
    : { aperture: 0.0381, length: 0.032, wall: 0.008, strap: 0.08, strapWidth: 0.04, mass: 0.085 };
  const aperture = input.aperture ?? defaults.aperture;
  const length = input.length ?? defaults.length;
  const wall = input.wall ?? defaults.wall;
  const strap = input.strap ?? defaults.strap;
  const strapWidth = input.strapWidth ?? defaults.strapWidth;
  const color = input.color ?? "#3a2a1e";
  const ringRadius = AutoMovieArchetypeMeasure.sum([
    AutoMovieArchetypeMeasure.product([0.5, aperture]),
    AutoMovieArchetypeMeasure.product([0.5, wall]),
  ]);
  const halfWall = AutoMovieArchetypeMeasure.product([0.5, wall]);
  return buildAssembly({
    parts: {
      loop: {
        shape: {
          type: "torus",
          radius: ringRadius,
          tube: halfWall,
          ...(input.section === "square" ? { sides: 4 } : {}),
        },
        at: [0, 0, 0],
        material: "leather", color, weight: { type: "allocated" },
      },
      strap: {
        shape: { type: "box", width: strapWidth, height: strap, depth: wall },
        at: [0, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, aperture]), AutoMovieArchetypeMeasure.product([0.5, strap]), wall]), 0],
        material: "leather", color, weight: { type: "allocated" },
      },
    },
    sites: {
      belt: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([0, length, 0], []),
      }),
      mount: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
      }),
    },
    totalKg: input.kg ?? defaults.mass,
  });
}
