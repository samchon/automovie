import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeCrosstie } from "../../../templates/architecture/AutoMovieArchetypeCrosstie";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Railway crosstie beam with top and edge contacts. */
export function declareCrosstiePart(input: AutoMovieArchetypeCrosstie.IPartParams = {}): IAutoMoviePartAssembly {
  const length: M = input.length ?? 2.6;
  const width: M = input.width ?? 0.225;
  const height: M = input.height ?? 0.18;
  const mass: M = input.mass ?? 80;
  const matter = { material: "wood", weight: { type: "allocated" as const, density: 800 } };
  const raw = AutoMovieArchetypeBlock.part({ matter, width: length, height, depth: width });
  const top = AutoMovieArchetypeContact.top({
    width: length,
    depth: width,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const edge = AutoMovieArchetypeContact.edge({
    length,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "max" }),
  });
  const body = AutoMovieArchetypePart.leaf({
    element: raw.element,
    ports: { ...raw.ports, edge: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both") },
    sites: { top, edge },
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(body) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      top: AutoMovieArchetypePart.ref("body", "top"),
      edge: AutoMovieArchetypePart.ref("body", "edge"),
    },
    sites: {
      top: AutoMovieArchetypePart.ref("body", "top"),
      edge: AutoMovieArchetypePart.ref("body", "edge"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}