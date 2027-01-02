import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const LOOP_MODELS: Readonly<Record<string, Readonly<Record<string, { readonly aperture: number }>>>> = {
  belt: {
    safariland692s: { aperture: 0.035 },
    rothco: { aperture: 0.0381 },
    highSpeedGear: { aperture: 0.0381 },
  },
};

/** Declare a belt loop or back sleeve for carrying a baton or weapon. */
export function declareWeaponLoopPart(input: {
  readonly kind?: "belt" | "back";
  readonly model?: string;
  readonly section?: "round" | "square";
  readonly strapAt?: "above" | "middle";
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
  const models = LOOP_MODELS[kind];
  const preset = input.model !== undefined && models !== undefined && Object.hasOwn(models, input.model)
    ? models[input.model]
    : undefined;
  const aperture = input.aperture ?? preset?.aperture ?? defaults.aperture;
  const length = input.length ?? defaults.length;
  const wall = input.wall ?? defaults.wall;
  const strap = input.strap ?? defaults.strap;
  const strapWidth = input.strapWidth ?? defaults.strapWidth;
  const color = input.color ?? "#3a2a1e";
  const strapAt = input.strapAt ?? "above";
  const halfAperture = AutoMovieArchetypeMeasure.product([0.5, aperture]);
  const halfWall = AutoMovieArchetypeMeasure.product([0.5, wall]);
  const ringRadius = AutoMovieArchetypeMeasure.sum([halfAperture, halfWall]);
  const strapPos: readonly [Measure, Measure, Measure] = strapAt === "middle"
    ? [0, 0, AutoMovieArchetypeMeasure.product([-1, ringRadius])]
    : [0, AutoMovieArchetypeMeasure.sum([halfAperture, AutoMovieArchetypeMeasure.product([0.5, strap]), wall]), 0];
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
        at: strapPos,
        material: "leather", color, weight: { type: "allocated" },
      },
    },
    sites: {
      belt: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([0, strapAt === "middle" ? 0 : length, 0], []),
      }),
      mount: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
      }),
    },
    totalKg: input.kg ?? defaults.mass,
  });
}
