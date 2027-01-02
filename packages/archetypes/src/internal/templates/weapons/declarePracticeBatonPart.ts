import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a training baton held near its butt and struck near its tip. */
export function declarePracticeBatonPart(input: {
  readonly model?: "mp24" | "mp26";
  readonly length?: Measure;
  readonly diameter?: Measure;
  readonly hold?: Measure;
  readonly sweet?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"shaft", string>>>;
} = {}): IAutoMoviePartAssembly {
  const model = input.model ?? "mp24";
  const length = input.length ?? AutoMovieArchetypeMeasure.product([model === "mp26" ? 26 : 24, AutoMovieArchetypeUnits.INCH]);
  const diameter = input.diameter ?? AutoMovieArchetypeMeasure.product([1.25, AutoMovieArchetypeUnits.INCH]);
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const hold = input.hold ?? 0.08;
  const sweet = input.sweet ?? 0.14;
  const color = input.colors?.shaft ?? "#2c2f33";
  const faceY = AutoMovieArchetypeMeasure.difference(length, sweet);
  const hasStated = input.kg !== undefined || model === "mp24";
  return buildAssembly({
    parts: {
      shaft: {
        shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: length, outer: radius }] },
        material: "plastic", color,
        weight: hasStated ? { type: "allocated" } : { type: "density", kgPerM3: 900 },
      },
    },
    ...(hasStated ? { totalKg: input.kg ?? 0.45 } : {}),
    sites: {
      grip: AutoMovieArchetypeContact.grip({
        frame: AutoMovieArchetypeLocalFrame.facing([0, hold, 0], [0, 0, -1], [0, 1, 0]),
        length: 0.1,
        radius,
      }),
      face: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.facing([0, faceY, radius], [0, 0, 1], [0, 1, 0]),
      }),
    },
  });
}
