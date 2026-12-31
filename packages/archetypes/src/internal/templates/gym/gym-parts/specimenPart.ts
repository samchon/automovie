import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { authoredLimit } from "../authored-measures/authoredLimit";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { forwarded } from "../part-templates/mechanism/forwarded";

/** Ask for each measurement that the selected specimen must supply in place of a catalogue row. */
export function specimenPart<D extends string>(
  family: string,
  units: Readonly<Record<D, AutoMovieModelUnit>>,
  input: Readonly<Partial<Record<D, IStandingBodies.Measure>>>,
  build: (measure: (name: D) => IStandingBodies.Measure) => IAutoMoviePartAssembly,
): IAutoMoviePartAssembly {
  const limits: Partial<Record<D, IAutoMovieModelLimit<D>>> = {};
  const bindings: Record<string, IAutoMovieModelDeclaration.IExpression<string>> = {};
  for (const key in units) {
    if (Object.hasOwn(units, key)) {
      limits[key] = authoredLimit<D>(units[key], `A specimen states its ${key}.`);
      const value = input[key];
      if (value !== undefined) bindings[key] = value;
    }
  }
  const built = build((name) => ({ dimension: name }));
  const draw = AutoMovieArchetypeDraw.draw<D>({ family, units, limits, unseeded: "midpoint" });
  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(built, { draw, bindings }) },
    joins: {},
    ...forwarded("drawn", built),
  });
}
