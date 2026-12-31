import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import type { AutoMovieArchetypeHandrailBar } from "../../../templates/architecture/AutoMovieArchetypeHandrailBar";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Horizontal handrail bar with a grip site and end mounts. */
export function declareHandrailBarPart(input: AutoMovieArchetypeHandrailBar.IPartParams = {}): IAutoMoviePartAssembly {
  const length: M = input.length ?? 1.2;
  const diameter: M = input.diameter ?? 0.04;
  const mass: M = input.mass ?? 12;
  const radius: M = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const matter = { material: "stainlessSteel", weight: { type: "allocated" as const, density: 8000 } };
  const bar = AutoMovieArchetypeBar.straight({ matter, length, radius, grips: { bar: { at: AutoMovieArchetypeMeasure.product([0.5, length]), length } } });
  const body = AutoMovieArchetypePart.leaf({
    element: bar.element,
    ports: { ...bar.ports, bar: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 1, 0]), "both") },
    ...(bar.sites === undefined ? {} : { sites: bar.sites }),
  });
  return AutoMovieArchetypePart.assemble({
    base: "bar",
    uses: { bar: AutoMovieArchetypePart.use(body) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("bar", "base"),
      bar: AutoMovieArchetypePart.ref("bar", "bar"),
      top: AutoMovieArchetypePart.ref("bar", "top"),
    },
    sites: { bar: AutoMovieArchetypePart.ref("bar", "bar") },
    totalKg: mass,
  });
}