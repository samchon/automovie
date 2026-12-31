import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a spoked carriage wheel about its axle along +Y. */
export function declareStageWheelPart(input: {
  readonly radius: Measure;
  readonly boreRadius: Measure;
  readonly width: Measure;
  readonly naveRadius?: Measure;
  readonly naveLength?: Measure;
  readonly spokeRadius?: Measure;
  readonly spokes?: number;
  readonly kg: Measure;
  readonly colors?: Readonly<Partial<Record<"tire" | "wood" | "iron", string>>>;
}): IAutoMoviePartAssembly {
  const radius = input.radius;
  const bore = input.boreRadius;
  const width = input.width;
  const naveRadius = input.naveRadius ?? AutoMovieArchetypeMeasure.product([3, bore]);
  const naveLength = input.naveLength ?? AutoMovieArchetypeMeasure.product([3, width]);
  const color = input.colors?.wood ?? "#6b5a3e";
  const rim = input.colors?.tire ?? "#3f4246";
  return buildAssembly({
    parts: {
      felloe: {
        shape: {
          type: "tube",
          stations: [{ y: 0, outer: radius, inner: AutoMovieArchetypeMeasure.difference(radius, 0.05) }, { y: width, outer: radius, inner: AutoMovieArchetypeMeasure.difference(radius, 0.05) }],
        },
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, width]), 0], []),
        material: "wood", color, weight: { type: "allocated" },
      },
      nave: {
        shape: { type: "tube", stations: [{ y: 0, outer: naveRadius, inner: bore }, { y: naveLength, outer: naveRadius, inner: bore }] },
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, naveLength]), 0], []),
        material: "wood", color, weight: { type: "allocated" },
      },
    },
    sites: {
      rim: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([0, radius, 0], []),
      }),
    },
    ports: { base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "both" } },
    totalKg: input.kg,
  });
}
