import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeBollard } from "../../../templates/architecture/AutoMovieArchetypeBollard";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Ground-standing steel bollard with shaft grip and top surface. */
export function declareBollardPart(input: AutoMovieArchetypeBollard.IPartParams = {}): IAutoMoviePartAssembly {
  const diameter: M = input.diameter ?? 0.114;
  const height: M = input.height ?? 1.0;
  const mass: M = input.mass ?? 50;
  const radius: M = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const halfHeight: M = AutoMovieArchetypeMeasure.product([0.5, height]);
  const matter = { material: "steel", weight: { type: "allocated" as const, density: 7850 } };
  const shaft = AutoMovieArchetypeTurned.solid({
    matter,
    stations: [
      { y: 0, radius },
      { y: height, radius },
    ],
    grips: { post: { at: halfHeight, length: height, radius } },
  });
  const top = AutoMovieArchetypeContact.top({
    width: diameter,
    depth: diameter,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const surface = AutoMovieArchetypePart.leaf({
    element: shaft.element,
    ports: shaft.ports,
    sites: { post: shaft.sites?.post ?? top, top },
  });
  return AutoMovieArchetypePart.assemble({
    base: "shaft",
    uses: { shaft: AutoMovieArchetypePart.use(surface) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("shaft", "base"),
      post: AutoMovieArchetypePart.ref("shaft", "base"),
      top: AutoMovieArchetypePart.ref("shaft", "top"),
    },
    sites: {
      post: AutoMovieArchetypePart.ref("shaft", "post"),
      top: AutoMovieArchetypePart.ref("shaft", "top"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}